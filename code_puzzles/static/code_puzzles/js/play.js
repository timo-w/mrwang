$(document).ready(function () {

    console.log("Play puzzle script loaded!");

    const $resultMessage = $("#resultMessage");
    const $checkButton = $("#checkButton");
    const $showCorrect = $("#showCorrect");

    // Find and wrap the first visible occurrence of token inside a highlighted <code> element.
    // Returns true if wrapped.
    function wrapTokenInHighlightedCode($code, token, answer) {
        const root = $code[0];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
        let node;
        while ((node = walker.nextNode())) {
            const idx = node.nodeValue.indexOf(token);
            if (idx !== -1) {
                const beforeText = node.nodeValue.slice(0, idx);
                const afterText = node.nodeValue.slice(idx + token.length);
                const parent = node.parentNode;

                if (beforeText) parent.insertBefore(document.createTextNode(beforeText), node);

                // wrapper keeps Prism styling because tokenText is plain text inside wrapper
                const wrapper = document.createElement("span");
                wrapper.className = "blank-wrapper";
                wrapper.setAttribute("data-answer", answer);

                const tokenText = document.createElement("span");
                tokenText.className = "blank-token";
                tokenText.textContent = token;
                wrapper.appendChild(tokenText);

                const input = document.createElement("input");
                input.className = "blank-input";
                input.setAttribute("aria-label", "blank");
                input.style.position = "absolute";
                input.style.top = "0";
                input.style.left = "0";
                input.style.background = "transparent";
                input.style.border = "1px solid #888";
                input.style.boxSizing = "border-box";
                input.style.padding = "0 4px";
                wrapper.appendChild(input);

                // create a relatively positioned container so absolute input aligns
                const container = document.createElement("span");
                container.style.position = "relative";
                container.style.display = "inline-block";
                container.appendChild(wrapper);

                parent.insertBefore(container, node);

                if (afterText) parent.insertBefore(document.createTextNode(afterText), node);
                parent.removeChild(node);

                // adjust input width to token width after layout
                setTimeout(() => {
                    // measure tokenText
                    const tokenRect = tokenText.getBoundingClientRect();
                    const computedWidth = Math.max(30, Math.ceil(tokenRect.width + 8));
                    input.style.width = computedWidth + "px";
                    // vertically center input relative to token
                    input.style.height = Math.max(18, Math.ceil(tokenRect.height)) + "px";
                    input.style.lineHeight = tokenRect.height + "px";
                    // ensure input inherits font
                    input.style.font = window.getComputedStyle(tokenText).font;
                }, 0);

                return true;
            }
        }
        return false;
    }


    // -----------------------------
    // REORDER PUZZLE
    // -----------------------------
    if (PUZZLE_TYPE === "reorder") {

        const $sortable = $("#sortableLines");

        // Shuffle lines
        if ($sortable.length && $sortable.children().length > 0) {
            const items = $sortable.children().toArray();

            for (let i = items.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [items[i], items[j]] = [items[j], items[i]];
            }

            $sortable.empty();
            items.forEach(it => $sortable.append(it));
        }

        // Indent + Prism highlight each line
        $("#sortableLines .sortable-item code").each(function () {
            const raw = $(this).text();
            const language = $(this).closest(".sortable-item").data("language");
            const indented = indentCode(language, raw);
            $(this).text(indented);
            Prism.highlightElement(this);
        });

        // Enable drag/drop
        new Sortable($sortable[0], { animation: 150 });

        // Check order
        $checkButton.on("click", function (e) {
            e.preventDefault();

            const userOrder = $("#sortableLines .sortable-item")
                .map(function () { return parseInt($(this).data("line-number")); })
                .get();

            const correctOrder = [...userOrder].slice().sort((a, b) => a - b);
            const isCorrect = JSON.stringify(userOrder) === JSON.stringify(correctOrder);

            if (isCorrect) {
                $resultMessage.html("<b style='color: green;'>Correct!</b>");
                $showCorrect.hide();
                $checkButton.hide();

                confetti({
                    particleCount: 100,
                    angle: 90,
                    spread: 100,
                    origin: { x: 0.5, y: 1 }
                });

                $("#sortableLines .sortable-item").each(function () {
                    $(this).addClass("correct-line");
                    setTimeout(() => $(this).removeClass("correct-line"), 1000);
                });

            } else {
                $resultMessage.html("<b style='color: red;'>Not correct. Try again!</b>");
                $showCorrect.show();

                $("#sortableLines").addClass("incorrect-shake");
                setTimeout(() => $("#sortableLines").removeClass("incorrect-shake"), 400);
            }
        });

        // Show correct order
        $showCorrect.on("click", function () {
            const $list = $("#sortableLines");
            const sortedItems = $list.children(".sortable-item")
                .toArray()
                .sort((a, b) => parseInt($(a).data("line-number")) - parseInt($(b).data("line-number")));

            $list.empty();
            sortedItems.forEach(item => $list.append(item));

            $resultMessage.html("<b style='color: blue;'>Correct order shown.</b>");
            $showCorrect.hide();
            $checkButton.hide();
        });
    }

    // -----------------------------
    // FILL‑IN‑THE‑BLANK (Prism‑compatible overlay)
    // -----------------------------
    else if (PUZZLE_TYPE === "fill_blank") {

        const $lines = $("#fillBlanks .code-line");

        $lines.each(function () {
            const $line = $(this);
            const language = $line.data("language");
            const $code = $line.find("code");

            // Get raw code text (do not remove the <code> element)
            const raw = $code.text();

            // Indent first
            const indented = indentCode(language, raw);

            // Put indented plain text into the code element and let Prism highlight it
            $code.text(indented);
            Prism.highlightElement($code[0]);

            // Tokenise simply to choose a token to blank (identifiers only)
            const tokens = indented.split(/(\s+|[^A-Za-z0-9_]+)/g);
            const blankable = tokens
                .map((tok, ti) => ({ tok, ti }))
                .filter(t => /^[A-Za-z_][A-Za-z0-9_]*$/.test(t.tok));

            if (blankable.length === 0) return;

            // choose first candidate (you can change selection logic)
            const chosen = blankable[0];

            // Try to wrap the token inside the highlighted DOM
            const tokenToBlank = chosen.tok;
            const wrapped = wrapTokenInHighlightedCode($code, tokenToBlank, tokenToBlank);

            // Fallback: if wrapping failed (rare), replace token text with a visible input after the code
            if (!wrapped) {
                // append a visible input after the code as a fallback
                const fallbackInput = document.createElement("input");
                fallbackInput.className = "blank-input";
                fallbackInput.setAttribute("data-answer", tokenToBlank);
                $code.after(fallbackInput);
            }
        });

        // Check answers
        $("#checkButton").on("click", function () {
            let allCorrect = true;

            $(".blank-input").each(function () {
                const $inp = $(this);
                const correct = $inp.closest(".blank-wrapper").attr("data-answer") || $inp.attr("data-answer") || "";
                const user = String($inp.val() || "").trim();

                if (user.toLowerCase() === String(correct).toLowerCase()) {
                    $inp.addClass("blank-correct").removeClass("blank-wrong");
                } else {
                    $inp.addClass("blank-wrong").removeClass("blank-correct");
                    allCorrect = false;
                }
            });

            if (allCorrect) {
                $("#resultMessage").html("<b style='color: green;'>All correct!</b>");
                $("#checkButton").hide();
                $("#showCorrect").hide();

                confetti({
                    particleCount: 100,
                    angle: 90,
                    spread: 100,
                    origin: { x: 0.5, y: 1 }
                });

            } else {
                $("#resultMessage").html("<b style='color: red;'>Not quite, try again.</b>");
                $("#showCorrect").show();

                $("#fillBlanks").addClass("incorrect-shake");
                setTimeout(() => $("#fillBlanks").removeClass("incorrect-shake"), 400);
            }
        });

        // Show correct answers
        $("#showCorrect").on("click", function () {
            $(".blank-wrapper").each(function () {
                const answer = $(this).data("answer");
                $(this).find("input").val(answer).addClass("blank-correct").removeClass("blank-wrong");
            });
            // fallback inputs (if any)
            $(".blank-input[data-answer]").each(function () {
                const $i = $(this);
                if (!$i.closest(".blank-wrapper").length) {
                    $i.val($i.attr("data-answer")).addClass("blank-correct").removeClass("blank-wrong");
                }
            });

            $("#resultMessage").html("<b style='color: blue;'>Answers shown.</b>");
            $("#checkButton").hide();
            $("#showCorrect").hide();
        });
    }


    // -----------------------------
    // PROGRAM NAVIGATION (unchanged)
    // -----------------------------
    function goToIndex(i) {
        if (PROGRAM_COUNT > 0) i = (i + PROGRAM_COUNT) % PROGRAM_COUNT;
        const url = new URL(window.location.href);
        url.searchParams.set("i", i);
        if (TOPIC) url.searchParams.set("topic", TOPIC);
        else url.searchParams.delete("topic");
        window.location.href = url.toString();
    }

    $("#randomProgram").on("click", function () {
        if (PROGRAM_COUNT === 0) return;
        let rand = Math.floor(Math.random() * PROGRAM_COUNT);
        if (PROGRAM_COUNT > 1 && rand === CURRENT_INDEX) rand = (rand + 1) % PROGRAM_COUNT;
        goToIndex(rand);
    });

    $("#prevProgram").on("click", function () { goToIndex(CURRENT_INDEX - 1); });
    $("#nextProgram").on("click", function () { goToIndex(CURRENT_INDEX + 1); });

});

