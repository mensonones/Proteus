"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKILL_ALIASES = void 0;
exports.resolveOpenCodeConfigPath = resolveOpenCodeConfigPath;
exports.installOpenCodeSupport = installOpenCodeSupport;
exports.doctorOpenCodeSupport = doctorOpenCodeSupport;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const paths_1 = require("./paths");
exports.SKILL_ALIASES = [
    {
        source: "continuous-vuln-research",
        target: "proteus",
        description: "Coordinate Proteus continuous vulnerability research with memory, campaigns, delegation, validation gates, and report-grade discipline."
    },
    {
        source: "chaining",
        target: "proteus-chaining",
        description: "Develop non-obvious Proteus exploit chains from primitives, side effects, state drift, and component coupling."
    },
    {
        source: "checkpoint",
        target: "proteus-checkpoint",
        description: "Compress Proteus campaign or round state into a concise checkpoint with facts, killed paths, pivots, and next moves."
    },
    {
        source: "codebase-research",
        target: "proteus-codebase-research",
        description: "Map a codebase for Proteus research through architecture, dataflow, trust boundaries, invariants, and high-ROI branch material."
    },
    {
        source: "fuzzing",
        target: "proteus-fuzzing",
        description: "Design calibrated Proteus fuzzing and differential probes that learn input behavior instead of spraying generic payloads."
    },
    {
        source: "poc-exploit",
        target: "proteus-poc-exploit",
        description: "Build realistic Proteus PoC plans, labs, negative controls, and exploitability evidence for concrete candidates."
    },
    {
        source: "web-intel",
        target: "proteus-web-intel",
        description: "Gather Proteus security intelligence for known status, timelines, advisories, changelogs, docs, and duplicate risk."
    },
    {
        source: "web-research",
        target: "proteus-web-research",
        description: "Conduct authorized Proteus web research with campaign memory, chaining, fuzzing, intel, and PoC heuristics."
    },
    {
        source: "waf-bypass",
        target: "proteus-waf-bypass",
        description: "Design calibrated Proteus WAF evasion and filter bypass probes that learn how an edge filter discriminates benign from suspect input, one dimension at a time.",
        copyResources: true
    },
    {
        source: "mobile-reversing",
        target: "proteus-mobile-reversing",
        description: "Investigate Android/iOS mobile artifacts (APK/AAB/IPA, React Native/Hermes bundles, native libraries) for Proteus mobile-specific vulnerability research.",
        copyResources: true
    },
    {
        source: "maintainability-review",
        target: "maintainability-review",
        description: "Run a strict Proteus structural code quality review focused on maintainability, abstraction quality, and architecture drift."
    },
    {
        source: "logic-and-edge-case-review",
        target: "logic-and-edge-case-review",
        description: "Run a strict Proteus review focused on correctness, edge cases, race conditions, and logic bugs."
    },
    {
        source: "defensive-security-review",
        target: "defensive-security-review",
        description: "Run a strict Proteus application security review (AppSec) focused on Git diffs."
    },
    {
        source: "performance-scale-review",
        target: "performance-scale-review",
        description: "Run a strict Proteus review focused on performance bottlenecks, scalability, and algorithmic efficiency."
    },
    {
        source: "meta/full-review",
        target: "full-review",
        description: "Orchestrate a complete 360-degree Proteus review: logic-and-edge-case-review, defensive-security-review, and performance-scale-review sequentially."
    }
];
function resolveOpenCodeConfigPath(targetRoot) {
    const jsonPath = node_path_1.default.join(targetRoot, "opencode.json");
    const jsoncPath = node_path_1.default.join(targetRoot, "opencode.jsonc");
    if (node_fs_1.default.existsSync(jsonPath))
        return jsonPath;
    if (node_fs_1.default.existsSync(jsoncPath))
        return jsoncPath;
    return jsonPath;
}
function installOpenCodeSupport(root, options = {}) {
    const targetRoot = options.global ? (0, paths_1.openCodeGlobalConfigDir)() : node_path_1.default.resolve(root ?? process.cwd());
    const assetsRoot = options.global ? targetRoot : node_path_1.default.join(targetRoot, ".opencode");
    const configPath = resolveOpenCodeConfigPath(targetRoot);
    const result = {
        root: targetRoot,
        configPath,
        created: [],
        updated: [],
        skipped: [],
        advisories: []
    };
    (0, paths_1.ensureDir)(targetRoot);
    installOpenCodeConfig(targetRoot, assetsRoot, result, options);
    installOpenCodeInstructions(assetsRoot, result, options);
    installOpenCodeCommand(assetsRoot, result, options);
    installOpenCodeSkills(assetsRoot, result, options);
    installOpenCodeAgents(assetsRoot, result, options);
    installOpenCodeTemplates(assetsRoot, result, options);
    return result;
}
function doctorOpenCodeSupport(root, options = {}) {
    const targetRoot = options.global ? (0, paths_1.openCodeGlobalConfigDir)() : node_path_1.default.resolve(root ?? process.cwd());
    const assetsRoot = options.global ? targetRoot : node_path_1.default.join(targetRoot, ".opencode");
    const configPath = resolveOpenCodeConfigPath(targetRoot);
    const configRead = readJsonConfig(configPath);
    const result = {
        root: targetRoot,
        config: {
            path: configPath,
            exists: node_fs_1.default.existsSync(configPath),
            validJson: configRead.ok,
            hasProteusMcp: hasProteusMcp(configRead.value),
            hasProteusInstructions: hasProteusInstructions(configRead.value)
        },
        assets: {
            commands: listNames(node_path_1.default.join(assetsRoot, "commands"), ".md"),
            agents: listNames(node_path_1.default.join(assetsRoot, "agents"), ".md"),
            skills: listSkillNames(node_path_1.default.join(assetsRoot, "skills")),
            templates: listNames(node_path_1.default.join(assetsRoot, "templates"))
        },
        ok: false,
        advisories: []
    };
    const configName = node_path_1.default.basename(configPath);
    const installHint = options.global ? "proteus opencode install --global" : "proteus opencode install --root <path>";
    if (!result.config.exists)
        result.advisories.push(`${configName} is missing. Run \`${installHint}\`.`);
    if (result.config.exists && !result.config.validJson)
        result.advisories.push(`${configName} is not valid JSON. Proteus will not modify JSONC/commented configs automatically.`);
    if (!result.config.hasProteusMcp)
        result.advisories.push(`${configName} does not enable the Proteus MCP server.`);
    if (!result.config.hasProteusInstructions)
        result.advisories.push(`${configName} does not reference the Proteus OpenCode instructions.`);
    for (const required of exports.SKILL_ALIASES.map((item) => item.target)) {
        if (!result.assets.skills.includes(required))
            result.advisories.push(`Missing OpenCode skill: ${required}`);
    }
    if (!result.assets.commands.includes("proteus"))
        result.advisories.push("Missing OpenCode command: /proteus");
    result.ok = result.config.validJson && result.config.hasProteusMcp && result.config.hasProteusInstructions && result.advisories.length === 0;
    return result;
}
function installOpenCodeConfig(targetRoot, assetsRoot, result, options) {
    const configPath = resolveOpenCodeConfigPath(targetRoot);
    const existing = readJsonConfig(configPath);
    if (node_fs_1.default.existsSync(configPath) && !existing.ok) {
        result.skipped.push(configPath);
        result.advisories.push(`Existing ${node_path_1.default.basename(configPath)} is not valid JSON. Add the Proteus MCP and instructions manually or rerun with --force to replace it.`);
        return;
    }
    const config = existing.value ?? {};
    config.$schema = typeof config.$schema === "string" ? config.$schema : "https://opencode.ai/config.json";
    config.mcp = isObject(config.mcp) ? config.mcp : {};
    // Launch the MCP server via absolute node + absolute mcp.js instead of the
    // bare `proteus-mcp` bin. GUI clients (e.g. OpenCode Desktop) are started from
    // the desktop environment and do NOT inherit the shell/nvm PATH, so a bare
    // `proteus-mcp` (and its `env node` shebang) is not resolvable and the server
    // fails to spawn. Absolute paths work regardless of the launcher's PATH.
    config.mcp.proteus = {
        type: "local",
        command: [process.execPath, node_path_1.default.resolve(__dirname, "mcp.js")],
        enabled: true,
        timeout: 15000
    };
    const instructionsPath = (0, paths_1.toRelative)(targetRoot, node_path_1.default.join(assetsRoot, "instructions", "proteus.md"));
    const instructions = Array.isArray(config.instructions) ? config.instructions.filter((item) => typeof item === "string") : [];
    if (!instructions.includes(instructionsPath))
        instructions.push(instructionsPath);
    config.instructions = instructions;
    config.permission = isObject(config.permission) ? config.permission : {};
    config.permission.skill = isObject(config.permission.skill) ? config.permission.skill : {};
    const nextContent = `${JSON.stringify(config, null, 2)}\n`;
    if (node_fs_1.default.existsSync(configPath)) {
        const current = node_fs_1.default.readFileSync(configPath, "utf8");
        if (current !== nextContent) {
            const backup = `${configPath}.proteus-backup-${new Date().toISOString().replace(/[:.]/g, "-")}`;
            node_fs_1.default.copyFileSync(configPath, backup);
        }
    }
    writeManagedFile(configPath, nextContent, result, options);
}
function installOpenCodeInstructions(assetsRoot, result, options) {
    const specialistNames = exports.SKILL_ALIASES.map((alias) => alias.target).filter((target) => target !== "proteus");
    const specialistList = specialistNames.map((name) => `\`${name}\``).join(", ").replace(/, ([^,]*)$/, ", and $1");
    const instructions = `# Proteus OpenCode Runtime

Proteus is available in this OpenCode project through:

- the \`proteus\` skill for coordinator-led continuous vulnerability research;
- specialist skills named ${specialistList};
- the local \`proteus\` MCP server, started through \`proteus-mcp\`;
- the \`/proteus\` command for starting the coordinator workflow.

When the user asks for Proteus research, load the \`proteus\` skill first. Use the specialist skills only when the current branch needs that specific method. Prefer MCP tools when available, and fall back to the \`proteus\` CLI when a tool is unavailable.
`;
    writeManagedFile(node_path_1.default.join(assetsRoot, "instructions", "proteus.md"), instructions, result, options);
}
function installOpenCodeCommand(assetsRoot, result, options) {
    const source = node_path_1.default.join(proteusPluginRoot(), "commands", "proteus.md");
    const command = node_fs_1.default.existsSync(source)
        ? node_fs_1.default.readFileSync(source, "utf8")
        : `---\ndescription: Run Proteus continuous vulnerability research for the current target.\n---\n\nLoad the proteus skill and run the coordinator workflow for: $ARGUMENTS\n`;
    writeManagedFile(node_path_1.default.join(assetsRoot, "commands", "proteus.md"), command, result, options);
}
function installOpenCodeSkills(assetsRoot, result, options) {
    const skillsRoot = node_path_1.default.join(proteusPluginRoot(), "skills");
    for (const alias of exports.SKILL_ALIASES) {
        const source = node_path_1.default.join(skillsRoot, alias.source, "SKILL.md");
        if (!node_fs_1.default.existsSync(source)) {
            result.advisories.push(`Packaged Proteus skill missing: ${alias.source}`);
            continue;
        }
        const destinationDir = node_path_1.default.join(assetsRoot, "skills", alias.target);
        if (isSymlink(destinationDir)) {
            result.skipped.push(destinationDir);
            result.advisories.push(`Skipped symlinked skill directory: ${destinationDir}. It is externally managed (for example by a separate ` +
                "install:*-skill script) and writing through it would overwrite the symlink target instead of this directory. " +
                "Remove the symlink first if you want Proteus to manage this skill directly.");
            continue;
        }
        const content = rewriteSkillFrontmatter(node_fs_1.default.readFileSync(source, "utf8"), alias.target, alias.description);
        writeManagedFile(node_path_1.default.join(destinationDir, "SKILL.md"), content, result, options);
        if (alias.copyResources) {
            installSkillResources(node_path_1.default.join(skillsRoot, alias.source), destinationDir, result, options);
        }
    }
}
function isSymlink(targetPath) {
    try {
        return node_fs_1.default.lstatSync(targetPath).isSymbolicLink();
    }
    catch {
        return false;
    }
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
function installOpenCodeAgents(assetsRoot, result, options) {
    const agentsRoot = node_path_1.default.join(proteusPluginRoot(), "agents");
    if (!node_fs_1.default.existsSync(agentsRoot))
        return;
    for (const entry of node_fs_1.default.readdirSync(agentsRoot, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith(".md"))
            continue;
        const source = node_path_1.default.join(agentsRoot, entry.name);
        const content = rewriteAgentFrontmatter(node_fs_1.default.readFileSync(source, "utf8"));
        writeManagedFile(node_path_1.default.join(assetsRoot, "agents", entry.name), content, result, options);
    }
}
function installOpenCodeTemplates(assetsRoot, result, options) {
    const templatesRoot = node_path_1.default.join(proteusPluginRoot(), "templates");
    if (!node_fs_1.default.existsSync(templatesRoot))
        return;
    for (const entry of node_fs_1.default.readdirSync(templatesRoot, { withFileTypes: true })) {
        if (!entry.isFile())
            continue;
        const source = node_path_1.default.join(templatesRoot, entry.name);
        writeManagedFile(node_path_1.default.join(assetsRoot, "templates", entry.name), node_fs_1.default.readFileSync(source, "utf8"), result, options);
    }
}
function rewriteSkillFrontmatter(content, name, description) {
    const body = stripFrontmatter(content);
    return `---\nname: ${name}\ndescription: ${description}\ncompatibility: opencode\nmetadata:\n  source: proteus\n---\n${body}`;
}
function rewriteAgentFrontmatter(content) {
    const parsed = parseFrontmatter(content);
    if (!parsed)
        return content;
    const lines = parsed.frontmatter.split(/\r?\n/).filter((line) => !/^mode\s*:/.test(line) && !/^permission\s*:/.test(line));
    const nameIndex = lines.findIndex((line) => /^name\s*:/.test(line));
    if (nameIndex >= 0)
        lines.splice(nameIndex, 1);
    const frontmatter = [...lines, "mode: subagent"].join("\n");
    return `---\n${frontmatter}\n---\n${parsed.body}`;
}
function stripFrontmatter(content) {
    const parsed = parseFrontmatter(content);
    return parsed ? parsed.body : content;
}
function parseFrontmatter(content) {
    const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!match)
        return null;
    return {
        frontmatter: match[1] ?? "",
        body: content.slice(match[0].length)
    };
}
function writeManagedFile(filePath, content, result, options) {
    (0, paths_1.ensureDir)(node_path_1.default.dirname(filePath));
    if (node_fs_1.default.existsSync(filePath) && !options.force) {
        const current = node_fs_1.default.readFileSync(filePath, "utf8");
        if (current === content) {
            result.skipped.push(filePath);
            return;
        }
        result.skipped.push(filePath);
        result.advisories.push(`Skipped existing file: ${filePath}. Rerun with --force to update it.`);
        return;
    }
    const existed = node_fs_1.default.existsSync(filePath);
    node_fs_1.default.writeFileSync(filePath, content);
    (existed ? result.updated : result.created).push(filePath);
}
function stripJsoncComments(text) {
    let insideString = false;
    let escape = false;
    let insideSingleComment = false;
    let insideBlockComment = false;
    let result = "";
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const next = text[i + 1];
        if (insideSingleComment) {
            if (char === "\n" || char === "\r") {
                insideSingleComment = false;
                result += char;
            }
            continue;
        }
        if (insideBlockComment) {
            if (char === "*" && next === "/") {
                insideBlockComment = false;
                i++;
            }
            continue;
        }
        if (insideString) {
            result += char;
            if (escape) {
                escape = false;
            }
            else if (char === "\\") {
                escape = true;
            }
            else if (char === '"') {
                insideString = false;
            }
            continue;
        }
        if (char === '"') {
            insideString = true;
            result += char;
            continue;
        }
        if (char === "/" && next === "/") {
            insideSingleComment = true;
            i++;
            continue;
        }
        if (char === "/" && next === "*") {
            insideBlockComment = true;
            i++;
            continue;
        }
        result += char;
    }
    return result.replace(/,(\s*[}\]])/g, "$1");
}
function readJsonConfig(filePath) {
    if (!node_fs_1.default.existsSync(filePath))
        return { ok: true, value: null };
    try {
        const raw = node_fs_1.default.readFileSync(filePath, "utf8");
        const parsed = JSON.parse(stripJsoncComments(raw));
        if (!isObject(parsed))
            return { ok: false, value: null };
        return { ok: true, value: parsed };
    }
    catch {
        return { ok: false, value: null };
    }
}
function hasProteusMcp(config) {
    if (!config || !isObject(config.mcp))
        return false;
    const proteus = config.mcp.proteus;
    if (!isObject(proteus) || proteus.type !== "local" || !Array.isArray(proteus.command) || proteus.enabled === false)
        return false;
    // Accept both the legacy bare-bin form (`proteus-mcp`) and the absolute
    // node + mcp.js form emitted for GUI-safe launching.
    return proteus.command.some((entry) => typeof entry === "string" && (entry.includes("proteus-mcp") || entry.endsWith("mcp.js")));
}
function hasProteusInstructions(config) {
    if (!config || !Array.isArray(config.instructions))
        return false;
    return config.instructions.some((item) => typeof item === "string" && item.replace(/\\/g, "/").endsWith("instructions/proteus.md"));
}
function listNames(dir, suffix) {
    if (!node_fs_1.default.existsSync(dir))
        return [];
    return node_fs_1.default.readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isFile() && (!suffix || entry.name.endsWith(suffix)))
        .map((entry) => suffix ? entry.name.slice(0, -suffix.length) : entry.name)
        .sort();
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
function proteusPluginRoot() {
    return node_path_1.default.resolve(__dirname, "..", "plugins", "proteus");
}
function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
