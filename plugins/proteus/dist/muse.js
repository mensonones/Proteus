"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultMuseSkillsDir = defaultMuseSkillsDir;
exports.museSkillTargets = museSkillTargets;
exports.installMuseSupport = installMuseSupport;
exports.doctorMuseSupport = doctorMuseSupport;
const node_fs_1 = __importDefault(require("node:fs"));
const node_os_1 = __importDefault(require("node:os"));
const node_path_1 = __importDefault(require("node:path"));
const opencode_1 = require("./opencode");
const paths_1 = require("./paths");
const COORDINATOR_DESCRIPTION = "Coordinate Proteus continuous vulnerability research in Muse: drive the Proteus CLI runtime and .vros memory, delegate bounded specialist fronts to Muse subagents, enforce validation gates, and only research authorized targets.";
function defaultMuseSkillsDir() {
    if (process.env.PROTEUS_MUSE_SKILLS_DIR) {
        return node_path_1.default.resolve(process.env.PROTEUS_MUSE_SKILLS_DIR);
    }
    return node_path_1.default.join(node_os_1.default.homedir(), "workspace", "custom-skills");
}
function museSkillTargets() {
    return ["proteus", ...opencode_1.SKILL_ALIASES.filter((alias) => alias.target !== "proteus").map((alias) => alias.target)];
}
function installMuseSupport(options = {}) {
    const skillsDir = node_path_1.default.resolve(options.skillsDir ?? defaultMuseSkillsDir());
    const result = {
        skillsDir,
        runtimeCli: runtimeCliPath(),
        skills: museSkillTargets(),
        created: [],
        updated: [],
        skipped: [],
        advisories: []
    };
    (0, paths_1.ensureDir)(skillsDir);
    installCoordinatorSkill(skillsDir, result, options);
    installSpecialistSkills(skillsDir, result, options);
    installTemplates(skillsDir, result, options);
    installRuntimePointer(skillsDir, result, options);
    return result;
}
function doctorMuseSupport(options = {}) {
    const skillsDir = node_path_1.default.resolve(options.skillsDir ?? defaultMuseSkillsDir());
    const coordinatorPath = node_path_1.default.join(skillsDir, "proteus", "SKILL.md");
    const coordinatorExists = node_fs_1.default.existsSync(coordinatorPath);
    const coordinatorContent = coordinatorExists ? node_fs_1.default.readFileSync(coordinatorPath, "utf8") : "";
    const installed = listSkillNames(skillsDir);
    const missingSkills = museSkillTargets().filter((name) => !installed.includes(name));
    const result = {
        skillsDir,
        runtimeCli: runtimeCliPath(),
        runtimeCliExists: node_fs_1.default.existsSync(runtimeCliPath()),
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
    if (!coordinatorExists)
        result.advisories.push(`Muse coordinator skill is missing. Run \`${installHint}\`.`);
    if (coordinatorExists && !result.coordinator.declaresProteus) {
        result.advisories.push("Installed proteus/SKILL.md does not declare `name: proteus` in its frontmatter.");
    }
    for (const missing of missingSkills) {
        if (missing !== "proteus")
            result.advisories.push(`Missing Muse skill: ${missing}`);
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
function installCoordinatorSkill(skillsDir, result, options) {
    const source = node_path_1.default.join(packageRoot(), "muse", "skills", "proteus", "SKILL.md");
    if (!node_fs_1.default.existsSync(source)) {
        result.advisories.push(`Packaged Muse coordinator skill missing: ${source}`);
        return;
    }
    const content = rewriteSkillFrontmatter(node_fs_1.default.readFileSync(source, "utf8"), "proteus", COORDINATOR_DESCRIPTION);
    writeManagedFile(node_path_1.default.join(skillsDir, "proteus", "SKILL.md"), content, result, options);
}
function installSpecialistSkills(skillsDir, result, options) {
    const skillsRoot = node_path_1.default.join(packageRoot(), "plugins", "proteus", "skills");
    for (const alias of opencode_1.SKILL_ALIASES) {
        // The Muse coordinator skill replaces the continuous-vuln-research
        // source that OpenCode installs under the `proteus` name.
        if (alias.target === "proteus")
            continue;
        const source = node_path_1.default.join(skillsRoot, alias.source, "SKILL.md");
        if (!node_fs_1.default.existsSync(source)) {
            result.advisories.push(`Packaged Proteus skill missing: ${alias.source}`);
            continue;
        }
        const destinationDir = node_path_1.default.join(skillsDir, alias.target);
        if (isSymlink(destinationDir)) {
            result.skipped.push(destinationDir);
            result.advisories.push(`Skipped symlinked skill directory: ${destinationDir}. It is externally managed and writing through it ` +
                "would overwrite the symlink target instead of this directory. Remove the symlink first if you want " +
                "Proteus to manage this skill directly.");
            continue;
        }
        const content = rewriteSkillFrontmatter(node_fs_1.default.readFileSync(source, "utf8"), alias.target, alias.description);
        writeManagedFile(node_path_1.default.join(destinationDir, "SKILL.md"), content, result, options);
        if (alias.copyResources) {
            installSkillResources(node_path_1.default.join(skillsRoot, alias.source), destinationDir, result, options);
        }
    }
}
function installTemplates(skillsDir, result, options) {
    const templatesRoot = node_path_1.default.join(packageRoot(), "plugins", "proteus", "templates");
    if (!node_fs_1.default.existsSync(templatesRoot))
        return;
    for (const entry of node_fs_1.default.readdirSync(templatesRoot, { withFileTypes: true })) {
        if (!entry.isFile())
            continue;
        const source = node_path_1.default.join(templatesRoot, entry.name);
        writeManagedFile(node_path_1.default.join(skillsDir, "proteus", "references", "templates", entry.name), node_fs_1.default.readFileSync(source, "utf8"), result, options);
    }
}
function installRuntimePointer(skillsDir, result, options) {
    const content = `# Proteus Runtime (generated by \`proteus muse install\`)

- Runtime CLI: \`${result.runtimeCli}\`
- Invoke it as: \`node "${result.runtimeCli}" <command>\`
- If a \`proteus\` bin is on PATH, \`proteus <command>\` is equivalent.
- Requires Node.js 24 or newer (current: ${process.version}).
- Re-run \`proteus muse install --force\` after moving or upgrading Proteus
  so this pointer stays accurate.
`;
    writeManagedFile(node_path_1.default.join(skillsDir, "proteus", "references", "runtime.md"), content, result, options);
}
function installSkillResources(sourceDir, destinationDir, result, options) {
    for (const child of ["scripts", "references"]) {
        const sourceChild = node_path_1.default.join(sourceDir, child);
        if (!node_fs_1.default.existsSync(sourceChild))
            continue;
        for (const filePath of listFilesRecursive(sourceChild)) {
            const basename = node_path_1.default.basename(filePath);
            if (basename === "__pycache__" || filePath.includes(`${node_path_1.default.sep}__pycache__${node_path_1.default.sep}`) || basename.endsWith(".pyc") || basename.endsWith(".pyo"))
                continue;
            const relative = node_path_1.default.relative(sourceDir, filePath);
            writeManagedFile(node_path_1.default.join(destinationDir, relative), node_fs_1.default.readFileSync(filePath, "utf8"), result, options);
        }
    }
}
function listFilesRecursive(dir) {
    const files = [];
    for (const entry of node_fs_1.default.readdirSync(dir, { withFileTypes: true })) {
        const entryPath = node_path_1.default.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...listFilesRecursive(entryPath));
        }
        else if (entry.isFile()) {
            files.push(entryPath);
        }
    }
    return files;
}
function rewriteSkillFrontmatter(content, name, description) {
    const body = stripFrontmatter(content);
    return `---\nname: ${name}\ndescription: ${description}\n---\n${body}`;
}
function stripFrontmatter(content) {
    const match = content.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
    return match ? content.slice(match[0].length) : content;
}
function writeManagedFile(filePath, content, result, options) {
    (0, paths_1.ensureDir)(node_path_1.default.dirname(filePath));
    if (node_fs_1.default.existsSync(filePath) && !options.force) {
        const current = node_fs_1.default.readFileSync(filePath, "utf8");
        result.skipped.push(filePath);
        if (current !== content) {
            result.advisories.push(`Skipped existing file: ${filePath}. Rerun with --force to update it.`);
        }
        return;
    }
    const existed = node_fs_1.default.existsSync(filePath);
    node_fs_1.default.writeFileSync(filePath, content);
    (existed ? result.updated : result.created).push(filePath);
}
function isSymlink(targetPath) {
    try {
        return node_fs_1.default.lstatSync(targetPath).isSymbolicLink();
    }
    catch {
        return false;
    }
}
function listSkillNames(dir) {
    if (!node_fs_1.default.existsSync(dir))
        return [];
    return node_fs_1.default.readdirSync(dir, { withFileTypes: true })
        .filter((entry) => isDirectoryEntry(dir, entry) && node_fs_1.default.existsSync(node_path_1.default.join(dir, entry.name, "SKILL.md")))
        .map((entry) => entry.name)
        .sort();
}
function isDirectoryEntry(dir, entry) {
    if (entry.isDirectory())
        return true;
    if (!entry.isSymbolicLink())
        return false;
    try {
        return node_fs_1.default.statSync(node_path_1.default.join(dir, entry.name)).isDirectory();
    }
    catch {
        return false;
    }
}
function packageRoot() {
    return node_path_1.default.resolve(__dirname, "..");
}
function runtimeCliPath() {
    return node_path_1.default.join(packageRoot(), "dist", "cli.js");
}
