// Prism‑only code functions

function indentVB(code) {
    const lines = code.split("\n");
    const indented = [];
    let level = 0;

    const increase = ["If", "While", "For", "Sub", "Function", "Do"];
    const decrease = ["End If", "End While", "End Sub", "End Function", "Loop", "Next"];

    for (let raw of lines) {
        let line = raw.trim();
        const isElse = line.startsWith("Else") && !line.startsWith("ElseIf");
        const isElseIf = line.startsWith("ElseIf");

        if (decrease.some(d => line.startsWith(d))) {
            level = Math.max(0, level - 1);
        }

        if (isElse || isElseIf) {
            indented.push("    ".repeat(Math.max(0, level - 1)) + line);
        } else {
            indented.push("    ".repeat(level) + line);
        }

        if (increase.some(i => line.startsWith(i))) {
            level++;
        }
    }

    return indented.join("\n");
}

function indentPython(code) {
    const lines = code.split("\n");
    const indented = [];
    let level = 0;

    for (let raw of lines) {
        let line = raw.trim();

        if (/^(elif|else|except|finally)\b/.test(line)) {
            level = Math.max(0, level - 1);
        }

        indented.push("    ".repeat(level) + line);

        if (line.endsWith(":")) {
            level++;
        }
    }

    return indented.join("\n");
}

function indentCode(language, code) {
    return language === "python" ? indentPython(code) : indentVB(code);
}
