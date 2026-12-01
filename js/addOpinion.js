const STORAGE_KEY = "rockBlogOpinions";

export default function processOpnFrmData(event) {
    event.preventDefault();

    const form = event.target;

    const newOpinion = {
        name: form.elements["meno"].value.trim(),
        email: form.elements["email"].value.trim(),
        imageUrl: form.elements["obrazok"].value.trim(),
        keywords: form.elements["kluc-slova"].value.trim(),
        genre: form.elements["zaner"].value,
        newsletter: form.elements["odber"].checked,
        comment: form.elements["nazor"].value.trim(),
        created: new Date()
    };

    const opinions = localStorage[STORAGE_KEY]
        ? JSON.parse(localStorage[STORAGE_KEY])
        : [];
    opinions.push(newOpinion);
    localStorage[STORAGE_KEY] = JSON.stringify(opinions);

    window.location.hash = "#opinions";
}
