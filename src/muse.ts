import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SKILL_ALIASES } from "./opencode";
import { ensureDir } from "./paths";

/**
 * Muse support.
 *
 * Muse (Meta's personal agent) has no native Proteus plugin surface: it
 * discovers custom skills as `SKILL.md` folders under
 * `~/workspace/custom-skills/`. This installer mirrors the OpenCode install
 * pattern (`proteus opencode install|doctor`) for that layout: it writes the
 * Muse coordinator skill (`muse/skills/proteus/SKILL.md` in this repo), the
 * packaged specialist skills, the research templates, and a generated
 * runtime pointer so the installed skill can invoke this CLI even when the
 * `proteus` bin is not on PATH. The coordinator drives the runtime through
 * the CLI and delegates specialist fronts to Muse subagents; there is no
 * MCP wiring and no Chimera requirement on this surface.
 */

export interface MuseInstallOptions {
  force?: boolean;
  /** Directory that holds Muse custom skills. Defaults to ~/workspace/custom-skills. */
  skillsDir?: string;
}

export interface MuseInstallResult {
  skillsDir: string;
  runtimeCli: string;
  skills: string[];
  created: string[];
  updated: string[];
  skipped: string[];
  advisories: string[];
}

export interface MuseDoctorResult {
  skillsDir: string;
  runtimeCli: string;
  runtimeCliExists: boolean;
  nodeVersion: string;
  skills: string[];
  missingSkills: string[];
  coordinator: {
    path: string;
    exists: boolean;
    declaresProteus: boolean;
  };
  ok: boolean;
  advisories: string[];
}

const COORDINATOR_DESCRIPTION =
  "Coordinate Proteus continuous vulnerability research in Muse: drive the Proteus CLI runtime and .vros memory, delegate bounded specialist fronts to Muse subagents, enforce validation gates, and only research authorized targets.";

export function defaultMuseSkillsDir(): string {
  if (process.env.PROTEUS_MUSE_SKILLS_DIR) {
    return path.resolve(process.env.PROTEUS_MUSE_SKILLS_DIR);
  }
  return path.join(os.homedir(), "workspace", "custom-skills");
}

export function museSkillTargets(): string[] {
  return ["proteus", ...SKILL_ALIASES.filter((alias) => alias.target !== "proteus").map((alias) => alias.target)];
}

export function installMuseSupport(options: MuseInstallOptions = {}): MuseInstallResult {
  const skillsDir = path.resolve(options.skillsDir ?? defaultMuseSkillsDir());
  const result: MuseInstallResult = {
    skillsDir,
    runtimeCli: runtimeCliPath(),
    skills: museSkillTargets(),
    created: [],
    updated: [],
    skipped: [],
    advisories: []
  };
  ensureDir(skillsDir);
  installCoordinatorSkill(skillsDir, result, options);
  installSpecialistSkills(skillsDir, result, options);
  installTemplates(skillsDir, result, options);
  installRuntimePointer(skillsDir, result, options);
  return result;
}

export function doctorMuseSupport(options: { skillsDir?: string } = {}): MuseDoctorResult {
  const skillsDir = path.resolve(options.skillsDir ?? defaultMuseSkillsDir());
  const coordinatorPath = path.join(skillsDir, "proteus", "SKILL.md");
  const coordinatorExists = fs.existsSync(coordinatorPath);
  const coordinatorContent = coordinatorExists ? fs.readFileSync(coordinatorPath, "utf8") : "";
  const installed = listSkillNames(skillsDir);
  const missingSkills = museSkillTargets().filter((name) => !installed.includes(name));
  const result: MuseDoctorResult = {
    skillsDir,
    runtimeCli: runtimeCliPath(),
    runtimeCliExists: fs.existsSync(runtimeCliPath()),
    nodeVersion: process.version,
    skills: installed,
    missingSkills,
    coordinator: {
      path: coordinatorPath,
      exists: coordinatorExists,
      declaresProteus: /^name:\s*proteus\s*$/m.test(coordinatorContent)
    },
    ok: false,
    advisories: []
  };
  const installHint = "proteus muse install";
  if (!coordinatorExists) result.advisories.push(`Muse coordinator skill is missing. Run \`${installHint}\`.`);
  if (coordinatorExists && !result.coordinator.declaresProteus) {
    result.advisories.push("Installed proteus/SKILL.md does not declare `name: proteus` in its frontmatter.");
  }
  for (const missing of missingSkills) {
    if (missing !== "proteus") result.advisories.push(`Missing Muse skill: ${missing}`);
  }
  if (!result.runtimeCliExists) {
    result.advisories.push(`Proteus runtime CLI not found at ${result.runtimeCli}. Rebuild or reinstall Proteus.`);
  }
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  if (nodeMajor < 24) {
    result.advisories.push(`Proteus requires Node.js 24 or newer; current runtime is ${process.version}.`);
  }
  result.ok =
    result.coordinator.exists &&
    result.coordinator.declaresProteus &&
    result.missingSkills.length === 0 &&
    result.runtimeCliExists &&
    nodeMajor >= 24;
  return result;
}

function installCoordinatorSkill(skillsDir: string, result: MuseInstallResult, options: MuseInstallOptions): void {
  const source = path.join(packageRoot(), "muse", "skills", "proteus", "SKILL.md");
  if (!fs.existsSync(source)) {
    result.advisories.push(`Packaged Muse coordinator skill missing: ${source}`);
    return;
  }
  const content = rewriteSkillFrontmatter(fs.readFileSync(source, "utf8"), "proteus", COORDINATOR_DESCRIPTION);
  writeManagedFile(path.join(skillsDir, "proteus", "SKILL.md"), content, result, options);
}

function installSpecialistSkills(skillsDir: string, result: MuseInstallResult, options: MuseInstallOptions): void {
  const skillsRoot = path.join(packageRoot(), "plugins", "proteus", "skills");
  for (const alias of SKILL_ALIASES) {
    // The Muse coordinator skill replaces the continuous-vuln-research
    // source that OpenCode installs under the `proteus` name.
    if (alias.target === "proteus") continue;
    const source = path.join(skillsRoot, alias.source, "SKILL.md");
    if (!fs.existsSync(source)) {
      result.advisories.push(`Packaged Proteus skill missing: ${alias.source}`);
      continue;
    }
    const destinationDir = path.join(skillsDir, alias.target);
    if (isSymlink(destinationDir)) {
      result.skipped.push(destinationDir);
      result.advisories.push(
        `Skipped symlinked skill directory: ${destinationDir}. It is externally managed and writing through it ` +
          "would overwrite the symlink target instead of this directory. Remove the symlink first if you want " +
          "Proteus to manage this skill directly."
      );
      continue;
    }
    const content = rewriteSkillFrontmatter(fs.readFileSync(source, "utf8"), alias.target, alias.description);
    writeManagedFile(path.join(destinationDir, "SKILL.md"), content, result, options);
    if (alias.copyResources) {
      installSkillResources(path.join(skillsRoot, alias.source), destinationDir, result, options);
    }
  }
}

function installTemplates(skillsDir: string, result: MuseInstallResult, options: MuseInstallOptions): void {
  const templatesRoot = path.join(packageRoot(), "plugins", "proteus", "templates");
  if (!fs.existsSync(templatesRoot)) return;
  for (const entry of fs.readdirSync(templatesRoot, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const source = path.join(templatesRoot, entry.name);
    writeManagedFile(
      path.join(skillsDir, "proteus", "references", "templates", entry.name),
      fs.readFileSync(source, "utf8"),
      result,
      options
    );
  }
}

function installRuntimePointer(skillsDir: string, result: MuseInstallResult, options: MuseInstallOptions): void {
  const content = `# Proteus Runtime (generated by \`proteus muse install\`)

- Runtime CLI: \`${result.runtimeCli}\`
- Invoke it as: \`node "${result.runtimeCli}" <command>\`
- If a \`proteus\` bin is on PATH, \`proteus <command>\` is equivalent.
- Requires Node.js 24 or newer (current: ${process.version}).
- Re-run \`proteus muse install --force\` after moving or upgrading Proteus
  so this pointer stays accurate.
`;
  writeManagedFile(path.join(skillsDir, "proteus", "references", "runtime.md"), content, result, options);
}

function installSkillResources(
  sourceDir: string,
  destinationDir: string,
  result: MuseInstallResult,
  options: MuseInstallOptions
): void {
  for (const child of ["scripts", "references"]) {
    const sourceChild = path.join(sourceDir, child);
    if (!fs.existsSync(sourceChild)) continue;
    for (const filePath of listFilesRecursive(sourceChild)) {
      const basename = path.basename(filePath);
      if (basename === "__pycache__" || filePath.includes(`${path.sep}__pycache__${path.sep}`) || basename.endsWith(".pyc") || basename.endsWith(".pyo")) continue;
      const relative = path.relative(sourceDir, filePath);
      writeManagedFile(path.join(destinationDir, relative), fs.readFileSync(filePath, "utf8"), result, options);
    }
  }
}

function listFilesRecursive(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRecursive(entryPath));
    } else if (entry.isFile()) {
      files.push(entryPath);
    }
  }
  return files;
}

function rewriteSkillFrontmatter(content: string, name: string, description: string): string {
  const body = stripFrontmatter(content);
  return `---\nname: ${name}\ndescription: ${description}\n---\n${body}`;
}

function stripFrontmatter(content: string): string {
  const match = content.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  return match ? content.slice(match[0].length) : content;
}

function writeManagedFile(
  filePath: string,
  content: string,
  result: MuseInstallResult,
  options: MuseInstallOptions
): void {
  ensureDir(path.dirname(filePath));
  if (fs.existsSync(filePath) && !options.force) {
    const current = fs.readFileSync(filePath, "utf8");
    result.skipped.push(filePath);
    if (current !== content) {
      result.advisories.push(`Skipped existing file: ${filePath}. Rerun with --force to update it.`);
    }
    return;
  }
  const existed = fs.existsSync(filePath);
  fs.writeFileSync(filePath, content);
  (existed ? result.updated : result.created).push(filePath);
}

function isSymlink(targetPath: string): boolean {
  try {
    return fs.lstatSync(targetPath).isSymbolicLink();
  } catch {
    return false;
  }
}

function listSkillNames(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => isDirectoryEntry(dir, entry) && fs.existsSync(path.join(dir, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
}

function isDirectoryEntry(dir: string, entry: fs.Dirent): boolean {
  if (entry.isDirectory()) return true;
  if (!entry.isSymbolicLink()) return false;
  try {
    return fs.statSync(path.join(dir, entry.name)).isDirectory();
  } catch {
    return false;
  }
}

function packageRoot(): string {
  return path.resolve(__dirname, "..");
}

function runtimeCliPath(): string {
  return path.join(packageRoot(), "dist", "cli.js");
}
