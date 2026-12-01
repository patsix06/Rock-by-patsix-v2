import Mustache from "./mustache.js";
import processOpnFrmData from "./addOpinion.js";
import initGuitar from "./guitar.js";

const STORAGE_KEY = "rockBlogOpinions";
const ARTICLES_PER_PAGE = 20;
const ARTICLES_URL = "https://wt.kpi.fei.tuke.sk/api/article";

const GENRES = {
    rockandroll: "Rock and Roll",
    klasicky: "Klasický rock",
    metal: "Metal",
    heavymetal: "Heavy Metal",
    glammetal: "Glam Metal"
};

function render(targetElm, templateId, data) {
    document.getElementById(targetElm).innerHTML =
        Mustache.render(document.getElementById(templateId).innerHTML, data);
}

function createHtml4opinions(targetElm) {
    const stored = localStorage[STORAGE_KEY];
    const opinions = stored ? JSON.parse(stored) : [];

    const views = opinions.map(o => ({
        name: o.name,
        email: o.email,
        imageUrl: o.imageUrl,
        hasImage: Boolean(o.imageUrl),
        keywords: o.keywords,
        hasKeywords: Boolean(o.keywords),
        genreLabel: GENRES[o.genre] ?? o.genre,
        newsletterMessage: o.newsletter
            ? "Chce dostávať novinky o blogu."
            : "Novinky o blogu nechce dostávať.",
        comment: o.comment,
        createdDate: new Date(o.created).toLocaleDateString("sk-SK")
    }));

    render(targetElm, "template-opinions", { opinions: views });
}

function fetchAndDisplayArticles(targetElm, offsetFromHash, maxFromHash) {
    const offset = Number(offsetFromHash) || 0;
    const max = Number(maxFromHash) || ARTICLES_PER_PAGE;
    const url = `${ARTICLES_URL}?max=${max}&offset=${offset}`;

    const showError = message =>
        render(targetElm, "template-articles-error", { errMessage: message });

    const ajax = new XMLHttpRequest();

    ajax.addEventListener("load", function () {
        if (this.status !== 200) {
            showError(`${this.status}: ${this.statusText}`);
            return;
        }
        const data = JSON.parse(this.responseText);
        const totalCount = data.meta.totalCount;

        render(targetElm, "template-articles", {
            articles: data.articles,
            hasPrev: offset > 0,
            hasNext: offset + max < totalCount,
            prevLink: `#articles/${Math.max(0, offset - max)}/${max}`,
            nextLink: `#articles/${offset + max}/${max}`,
            pageNo: Math.floor(offset / max) + 1,
            pageCount: Math.ceil(totalCount / max)
        });
    });

    ajax.addEventListener("error", () => showError("Server sa nepodarilo kontaktovať."));

    ajax.open("GET", url, true);
    ajax.send();
}

function staticRoute(hash) {
    return {
        hash: hash,
        target: "router-view",
        getTemplate: targetElm => render(targetElm, "template-" + hash, {})
    };
}

export default [
    {
        hash: "welcome",
        target: "router-view",
        getTemplate: targetElm => render(targetElm, "template-welcome", {})
    },
    staticRoute("rock"),
    staticRoute("interpreti"),
    staticRoute("albumy"),
    staticRoute("playlist"),
    {
        hash: "gitara",
        target: "router-view",
        getTemplate: targetElm => {
            render(targetElm, "template-gitara", {});
            initGuitar("guitar", "guitarChords", "guitarInfo");
        }
    },
    {
        hash: "articles",
        target: "router-view",
        getTemplate: fetchAndDisplayArticles
    },
    {
        hash: "opinions",
        target: "router-view",
        getTemplate: createHtml4opinions
    },
    {
        hash: "addOpinion",
        target: "router-view",
        getTemplate: targetElm => {
            render(targetElm, "template-addOpinion", {});
            document.getElementById("opinionForm").onsubmit = processOpnFrmData;
        }
    }
];
