const acorn = require("acorn");
const { spawnSync } = require("child_process");
function analyzeCode(code, language, fileName = "pasted-code") {
  const source = String(code ?? "");
  const lang = String(language || "other").toLowerCase();
  const lines = source.split(/\r?\n/);
  const findings = [];
    
  const add = (severity, issue, explanation, suggested_fix, line_number = 1) => findings.push({severity,issue,explanation,suggested_fix,file_name:fileName,line_number});
    // JavaScript syntax error detection
  if (lang === "javascript") {
    try {
      acorn.parse(source, {
        ecmaVersion: "latest",
        sourceType: "module",
        allowAwaitOutsideFunction: true
      });
    } catch (error) {
      add(
        "high",
        "JavaScript syntax error",
        error.message,
        "Check the syntax near the reported line and correct the error.",
        error.loc ? error.loc.line : 1
      );
    }
  }
  // Python syntax error detection
if (lang === "python") {
  const result = spawnSync("python", ["-c", "import ast, sys; ast.parse(sys.stdin.read())"], {
    input: source,
    encoding: "utf8"
  });

  if (result.status !== 0) {
    const errorMessage = result.stderr || "Invalid Python syntax.";

    const lineMatch = errorMessage.match(/line (\d+)/);

    add(
      "high",
      "Python syntax error",
      errorMessage.trim().split("\n").pop(),
      "Check the Python syntax near the reported line.",
      lineMatch ? Number(lineMatch[1]) : 1
    );
  }
}

  // Java syntax error detection
  if (lang === "java") {
    const result = spawnSync(
      "javac",
      ["-XDrawDiagnostics", "-proc:none", "-"],
      {
        input: source,
        encoding: "utf8"
      }
    );

    // javac does not accept source from stdin using "-" as a filename.
    // Use a temporary Java source file instead.
    const fs = require("fs");
    const os = require("os");
    const path = require("path");
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "cavire-java-"));
    const classNameMatch = source.match(/\bpublic\s+class\s+([A-Za-z_$][\w$]*)/);
    const className = classNameMatch ? classNameMatch[1] : "CavireTemp";
    const javaFile = path.join(tempDir, `${className}.java`);

    try {
      fs.writeFileSync(javaFile, source, "utf8");
      const javaResult = spawnSync(
        "javac",
        ["-proc:none", "-XDrawDiagnostics", javaFile],
        { encoding: "utf8" }
      );

      if (javaResult.status !== 0) {
        const errorMessage = javaResult.stderr || "Invalid Java syntax.";
        const lineMatch = errorMessage.match(/\.java:(\d+):/);

        add(
          "high",
          "Java syntax error",
          errorMessage.trim().split("\n")[0],
          "Check the Java syntax near the reported line.",
          lineMatch ? Number(lineMatch[1]) : 1
        );
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }

  // C and C++ syntax error detection
  if (lang === "c" || lang === "cpp" || lang === "c++") {
    const compiler = lang === "c" ? "gcc" : "g++";
    const fileType = lang === "c" ? "c" : "c++";

    const result = spawnSync(
      compiler,
      ["-x", fileType, "-fsyntax-only", "-"],
      {
        input: source,
        encoding: "utf8"
      }
    );

    if (result.error && result.error.code === "ENOENT") {
      add(
        "high",
        "Compiler not found",
        `${compiler} compiler is not available.`,
        "Install GCC/G++ and restart the backend."
      );
    } else if (result.status !== 0) {
      const errorMessage = result.stderr || "Invalid C/C++ syntax.";
      const lineMatch = errorMessage.match(/:(\d+):\d+:\s*(?:fatal )?error:/);

      add(
        "high",
        `${fileType.toUpperCase()} syntax error`,
        errorMessage.trim().split("\n")[0],
        "Check the syntax near the reported line.",
        lineMatch ? Number(lineMatch[1]) : 1
      );
    }
  }

  if (!source.trim()) add("high","Empty source code","No source code was provided.","Paste code or upload a source file.");
  const seen = new Map();
  lines.forEach((line,i)=>{
    const t=line.trim();
    if(!t||t.startsWith("//")||t.startsWith("#")||t.startsWith("*")) return;
    if(t.length>18&&seen.has(t)) add("low","Possible duplicate code",`This line repeats line ${seen.get(t)}.`,"Check whether the repeated statement is necessary.",i+1);
    else if(t.length>18) seen.set(t,i+1);
    if(/\b(password|api[_-]?key|secret|access[_-]?token)\b\s*[:=]\s*['"][^'"]{4,}['"]/i.test(line)) add("critical","Possible hard-coded secret","A credential-like value appears directly in source code.","Move the secret to an environment variable and rotate it if exposed.",i+1);
    if(/\beval\s*\(/.test(line)) add("high","Dynamic eval usage","Dynamic code execution can create injection and maintainability risks.","Avoid eval; parse data explicitly or use a safe constrained alternative.",i+1);
  });
  if(lang==="javascript"||lang==="typescript") lines.forEach((line,i)=>{
    if(/\bconsole\.(log|debug|info)\s*\(/.test(line)) add("info","Console logging","Debug logging was found.","Remove unnecessary debug output or use an application logger.",i+1);
    if(/\bdebugger\s*;?/.test(line)) add("low","Debugger statement","A debugger statement may pause production execution.","Remove debugger statements before production.",i+1);
    if(/\bvar\s+/.test(line)) add("low","Use of var","var has function scope and can cause unexpected behavior.","Prefer const, or let when reassignment is needed.",i+1);
    if(/==(?!=)/.test(line)&&!/^(\s*\/\/)/.test(line)) add("low","Loose equality","The == operator performs type coercion.","Use === when strict comparison is intended.",i+1);
    if(/!=([^=]|$)/.test(line)&&!/^(\s*\/\/)/.test(line)) add("low","Loose inequality","The != operator performs type coercion.","Use !== when strict comparison is intended.",i+1);
    if(/\.innerHTML\s*=/.test(line)) add("high","Potential HTML injection","Assigning untrusted content to innerHTML may enable XSS.","Prefer textContent or sanitize trusted HTML with a vetted sanitizer.",i+1);
  });
  else if(lang==="python") lines.forEach((line,i)=>{
    if(/^\s*except\s*:\s*(#.*)?$/.test(line)) add("medium","Bare except clause","A bare except can hide unexpected errors.","Catch the specific exception types expected by this code.",i+1);
    if(/^\s*from\s+\S+\s+import\s+\*/.test(line)) add("low","Wildcard import","Wildcard imports make dependencies unclear.","Import only the names this module uses.",i+1);
    if(/\bprint\s*\(/.test(line)) add("info","Print statement","A print statement was detected; it may be intentional.","Use logging for application diagnostics where appropriate.",i+1);
  });
  else if(lang==="java") lines.forEach((line,i)=>{
    if(/\bSystem\.out\.print(?:ln)?\s*\(/.test(line)) add("info","System.out logging","Console output was detected.","Use a logging framework for production diagnostics when appropriate.",i+1);
    if(/\bSystem\.err\.print(?:ln)?\s*\(/.test(line)) add("info","System.err output","Direct error-stream output was detected.","Use a logging framework for production diagnostics when appropriate.",i+1);
    if(/==\s*["']|["']\s*==\s*[A-Za-z_$]/.test(line)) add("medium","Possible String comparison error","Java String values should normally be compared by content using equals().","Use expectedString.equals(variable), or Objects.equals(a, b) when both may be null.",i+1);
  });
  else if(lang==="c"||lang==="cpp"||lang==="c++") lines.forEach((line,i)=>{
    if(/\bgets\s*\(/.test(line)) add("critical","Unsafe gets() usage","gets() cannot limit input length and can overflow the destination buffer.","Use fgets(buffer, sizeof buffer, stdin) and handle the trailing newline.",i+1);
    if(/\b(strcpy|strcat|sprintf)\s*\(/.test(line)) add("high","Potentially unsafe buffer operation","This function does not verify destination capacity.","Use a bounds-aware alternative and validate all input lengths.",i+1);
    if(/\bscanf\s*\(\s*["'][^"']*%s/.test(line)) add("medium","Unbounded scanf string input","A %s conversion without a field width can overflow its destination.","Set a field width smaller than the destination buffer size.",i+1);
    if(/\bprintf\s*\(/.test(line)) add("info","printf output","Console output was detected; it may be intentional.","Remove temporary debugging output if it is not required.",i+1);
    if(/\bcout\s*<<\s*["']/.test(line)) add("info","C++ console output","Console output was detected; it may be intentional.","Remove temporary debugging output if it is not required.",i+1);
  });
  else if(lang==="php") lines.forEach((line,i)=>{
    if(/\$_(?:GET|POST|REQUEST)\s*\[/.test(line)&&/(?:echo|print)\b/.test(line)) add("medium","Potential reflected output","Request data may be sent to output without visible escaping.","Escape output with htmlspecialchars(..., ENT_QUOTES, 'UTF-8').",i+1);
  });

  // Unused variable detection (basic pattern-based check)
  if (lang === "javascript" || lang === "typescript") {
    lines.forEach((line, i) => {
      const match = line.match(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/);
      if (match) {
        const variable = match[1];
        const occurrences = source.match(
          new RegExp(`\\b${variable.replace(/[$]/g, "\\$")}\\b`, "g")
        ) || [];

        if (occurrences.length === 1) {
          add(
            "low",
            "Possible unused variable",
            `The variable '${variable}' appears to be declared but not used elsewhere.`,
            `Remove '${variable}' if it is not needed, or use it in your code.`,
            i + 1
          );
        }
      }
    });
  }

  if (lang === "python") {
    lines.forEach((line, i) => {
      const match = line.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)/);
      if (match && !/^\s*(if|while|for|with|assert)\b/.test(line)) {
        const variable = match[1];
        const occurrences = source.match(
          new RegExp(`\\b${variable}\\b`, "g")
        ) || [];

        if (occurrences.length === 1) {
          add(
            "low",
            "Possible unused variable",
            `The variable '${variable}' appears to be assigned but not used elsewhere.`,
            `Remove '${variable}' if it is not needed, or use it in your code.`,
            i + 1
          );
        }
      }
    });
  }

  // Common missing import checks
  if (lang === "python") {
    const importChecks = [
      { alias: "np", module: "numpy", pattern: /\bnp\./ },
      { alias: "pd", module: "pandas", pattern: /\bpd\./ },
      { alias: "requests", module: "requests", pattern: /\brequests\./ }
    ];

    importChecks.forEach(item => {
      const imported = new RegExp(
        `^\\s*(?:import\\s+${item.module}\\b|from\\s+${item.module}\\s+import\\b)`,
        "m"
      );

      if (item.pattern.test(source) && !imported.test(source)) {
        add(
          "medium",
          "Possible missing import",
          `The code uses '${item.alias}' but no import for '${item.module}' was detected.`,
          `Add the appropriate import statement for '${item.module}'.`
        );
      }
    });
  }

  if (lang === "javascript" || lang === "typescript") {
    if (/\baxios\./.test(source) &&
        !/(?:import\s+.*\baxios\b|require\s*\(\s*["']axios["']\s*\))/.test(source)) {
      add(
        "medium",
        "Possible missing import",
        "Axios is used but an Axios import was not detected.",
        "Import axios from the axios package if it is required."
      );
    }
  }
  
  // Formatting issue: trailing whitespace
  lines.forEach((line, i) => {
    if (/[ \t]+$/.test(line)) {
      add(
        "low",
        "Trailing whitespace",
        "This line contains unnecessary spaces or tabs at the end.",
        "Remove trailing whitespace from this line.",
        i + 1
      );
    }
  });

  // Formatting issue: inconsistent indentation
  if (lang === "python") {
    const indentSizes = lines
      .filter(line => line.trim())
      .map(line => (line.match(/^ */) || [""])[0].length)
      .filter(size => size > 0);

    if (indentSizes.some(size => size % 4 !== 0)) {
      add(
        "low",
        "Inconsistent Python indentation",
        "Some lines do not use standard 4-space indentation.",
        "Use consistent 4-space indentation in Python code."
      );
    }
  }

  // Naming convention: JavaScript / TypeScript
  if (lang === "javascript" || lang === "typescript") {
    lines.forEach((line, i) => {
      const match = line.match(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/);
      if (match && /^[A-Z]/.test(match[1])) {
        add(
          "low",
          "Naming convention warning",
          `Variable '${match[1]}' starts with an uppercase letter.`,
          "Use camelCase for ordinary JavaScript variables.",
          i + 1
        );
      }
    });
  }

  // Basic JavaScript runtime-risk checks
  if (lang === "javascript" || lang === "typescript") {
    lines.forEach((line, i) => {
      if (/\bJSON\.parse\s*\(/.test(line)) {
        add(
          "medium",
          "Possible JSON parsing error",
          "JSON.parse() can throw an exception when the input is invalid.",
          "Validate the input or handle parsing with try/catch.",
          i + 1
        );
      }

      if (/\.\w+\s*\(/.test(line) && /\b(?:null|undefined)\b/.test(line)) {
        add(
          "medium",
          "Possible null or undefined access",
          "This line may access a value that could be null or undefined.",
          "Check the value before accessing its properties or methods.",
          i + 1
        );
      }

      if (/\bawait\b/.test(line) && !/^\s*\/\//.test(line)) {
        add(
          "info",
          "Async operation detected",
          "This line uses await. Ensure errors are handled appropriately.",
          "Use try/catch around asynchronous operations where needed.",
          i + 1
        );
      }
    });
  }


  const scrubbed=source.replace(/\/\*[\s\S]*?\*\//g,"").replace(/\/\/.*$/gm,"").replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g,'""');
  for(const [o,c,label] of [["{","}","braces"],["(",")","parentheses"],["[","]","brackets"]]){let b=0,under=false;for(const ch of scrubbed){if(ch===o)b++;if(ch===c){b--;if(b<0)under=true;}}if(b!==0||under)add("high","Possible delimiter mismatch",`The ${label} do not appear balanced.`,`Check opening and closing ${label}.`);}
  const patterns={javascript:/\bfunction\s+[\w$]+\s*\(|\b(?:const|let|var)\s+[\w$]+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,typescript:/\bfunction\s+[\w$]+\s*\(|\b(?:const|let|var)\s+[\w$]+\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,python:/^\s*def\s+\w+\s*\(/gm,java:/\b[\w$<>\[\]]+\s+[\w$]+\s*\([^;]*\)\s*\{/g,c:/\b[A-Za-z_]\w*\s+[*\s]*[A-Za-z_]\w*\s*\([^;]*\)\s*\{/g,cpp:/\b[A-Za-z_]\w*(?:::\w+)?\s+[*\s]*[A-Za-z_]\w*\s*\([^;]*\)\s*\{/g,"c++":/\b[A-Za-z_]\w*(?:::\w+)?\s+[*\s]*[A-Za-z_]\w*\s*\([^;]*\)\s*\{/g};
  const functionCount=(source.match(patterns[lang]||/\bfunction\s+\w+\s*\(/g)||[]).length;
  const classCount=(source.match(/\bclass\s+\w+/g)||[]).length;
  const decisions=(source.match(/\b(if|else if|for|while|case|catch)\b|&&|\|\||\?/g)||[]).length;
  
  const functionComplexities = [];
  const functionMatches = [...source.matchAll(
    /\bfunction\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{|(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g
  )];

  functionMatches.forEach((match, index) => {
    const start = match.index;
    const nextStart = functionMatches[index + 1]?.index ?? source.length;
    const functionCode = source.slice(start, nextStart);
    const complexity = Math.max(
      1,
      (functionCode.match(/\b(if|else if|for|while|case|catch)\b|&&|\|\||\?/g) || []).length + 1
    );

    functionComplexities.push({
      name: match[1] || match[2] || `function_${index + 1}`,
      complexity
    });
  });

  const metrics = {
    linesOfCode: lines.filter(x => x.trim()).length,
    totalLines: lines.length,
    functionCount,
    classCount,
    cyclomaticComplexityEstimate: Math.max(1, decisions + 1),
    functionComplexities,
    averageFunctionComplexity: functionComplexities.length
      ? Number((functionComplexities.reduce((sum, f) => sum + f.complexity, 0) / functionComplexities.length).toFixed(2))
      : 0,
    fileComplexity: Math.max(1, decisions + 1)
  };

  const deduction={critical:25,high:15,medium:8,low:4,info:1};
  const score=Math.max(0,100-findings.reduce((sum,f)=>sum+deduction[f.severity],0));
  return {findings,metrics,score,summary:findings.length?`Found ${findings.length} potential issue(s). Review each finding before changing your code.`:"No issues were detected by the basic static checks. This does not guarantee the code is error-free."};
}
module.exports={analyzeCode};
