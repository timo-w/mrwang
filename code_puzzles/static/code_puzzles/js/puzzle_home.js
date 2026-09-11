$(document).ready(function() {

    console.log("Puzzle script loaded!");

    const modal = $("#appModal");
    const modalTitle = $("#modalTitle");
    const modalTopics = $("#modalTopics");
    const modalDescription = $("#modalDescription");
    const modalCode = $("#modalCode");

    $(".grid-button-small").on("click", function() {
        const title = $(this).data("title");
        const topics = $(this).data("topics");
        const description = $(this).data("description");
        const language = $(this).data("language");

        let code = $(this).find(".program-code").text().replace(/\r/g, "");

        code = indentCode(language, code);

        modalTitle.text(title);
        modalTopics.text(topics || "None");
        modalDescription.text(description);

        modalCode.text(code);
        modalCode.removeClass().addClass(`language-${language}`);

        Prism.highlightElement(modalCode[0]);

        modal.addClass("show");
    });

});
