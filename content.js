/* Editable content is stored in content/*.json. Keep text as text, never HTML. */
(() => {
  const text = (value) => typeof value === "string" ? value.trim() : "";
  const node = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value) element.textContent = value;
    return element;
  };
  const safeLink = (value) => {
    try {
      const url = new URL(text(value));
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  };
  const safeImage = (value) => {
    const path = text(value);
    // Uploaded photos stay in this repository; no arbitrary remote image fetches.
    return /^\/?images\/[A-Za-z0-9_./% -]+\.(?:jpe?g|png|webp|gif|avif)$/i.test(path)
      && !path.includes("..") ? path : "";
  };
  const link = (value, label, className) => {
    const element = node("a", className, text(label));
    element.href = safeLink(value);
    element.target = "_blank";
    element.rel = "noopener noreferrer";
    return element;
  };
  const photo = (path, alt, className) => {
    const image = node("img", className);
    image.src = safeImage(path);
    image.alt = text(alt);
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => image.remove(), { once: true });
    return image;
  };
  const requireItems = (data, key, valid) => {
    if (!Array.isArray(data?.[key]) || !data[key].every(item => item && valid(item))) {
      throw new Error(`Invalid ${key} content`);
    }
    return data[key];
  };
  const renderTools = (data, selector = ".tool-grid") => {
    const items = requireItems(data, "items", item => text(item.title) && text(item.description) && safeLink(item.url) && text(item.linkLabel)
      && (!text(item.backupUrl) || (safeLink(item.backupUrl) && text(item.backupLabel))));
    const cards = items.map(item => {
      const card = node("article", "tool-card");
      card.append(node("h3", "", item.title), node("p", "", item.description));
      const actions = node("div", "tool-actions");
      const buttonClass = safeLink(item.backupUrl) ? "btn btn-secondary tool-link" : "tool-link";
      actions.append(link(item.url, item.linkLabel, buttonClass));
      if (safeLink(item.backupUrl)) {
        actions.append(link(item.backupUrl, item.backupLabel, buttonClass));
      }
      card.append(actions);
      if (safeLink(item.backupUrl)) card.append(node("p", "tool-host-note", "If one host is unavailable, try the other."));
      return card;
    });
    document.querySelector(selector).replaceChildren(...cards);
  };
  const renderNews = (data) => {
    const items = requireItems(data, "items", item => text(item.date) && text(item.text)
      && (item.links == null || (Array.isArray(item.links) && item.links.every(value => value && text(value.label) && safeLink(value.url)))));
    const createCard = (item, tag = "li") => {
      const card = node(tag, "news-item");
      card.append(node("span", "news-date", item.date));
      if (text(item.title)) card.append(node("h3", "news-title", item.title));
      const fullText = text(item.text);
      const excerpt = fullText.length > 180 ? fullText.slice(0, 170).replace(/\s+\S*$/, "") + "…" : fullText;
      card.append(node("p", "news-text", tag === "article" ? text(item.summary) || excerpt : fullText));
      const links = node("div", "news-links");
      (item.links || []).forEach(value => links.append(link(value.url, value.label)));
      if (links.children.length) card.append(links);
      return card;
    };
    const list = document.querySelector(".news-list");
    if (list) list.replaceChildren(...items.map(item => createCard(item)));
    const preview = document.getElementById("latest-news-preview");
    if (preview) {
      preview.replaceChildren(...(items.length ? [createCard(items[0], "article")] : []));
      document.getElementById("latest-news").hidden = items.length === 0;
    }
  };
  const renderPeople = (data) => {
    const items = requireItems(data, "items", item => text(item.name) && text(item.role) && text(item.initials)
      && (!text(item.url) || (safeLink(item.url) && text(item.linkLabel)))
      && (!text(item.photo) || safeImage(item.photo)));
    const cards = items.map(item => {
      const card = node("article", "person-card");
      const avatar = node("div", "person-avatar", item.initials);
      avatar.setAttribute("aria-hidden", "true");
      if (safeImage(item.photo)) avatar.append(photo(item.photo, "", "person-photo"));
      card.append(avatar, node("h3", "", item.name), node("p", "person-role", item.role));
      if (safeLink(item.url)) card.append(link(item.url, item.linkLabel, "person-focus-link"));
      return card;
    });
    document.querySelector(".people-grid").replaceChildren(...cards);
  };
  const renderGallery = (data) => {
    const items = requireItems(data, "photos", item => text(item.caption) && text(item.alt) && safeImage(item.image)
      && (!text(item.url) || safeLink(item.url)));
    const gallery = document.getElementById("lab-gallery");
    const newestFirst = [...items].reverse();
    const limit = Number(gallery.getAttribute("data-limit"));
    const visibleItems = limit > 0 ? newestFirst.slice(0, limit) : newestFirst;
    const cards = visibleItems.map(item => {
      const card = node("figure", "lab-photo");
      // A stable photo address lets news link to this moment in the full gallery.
      card.id = "photo-" + safeImage(item.image).split("/").pop().replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]/g, "-");
      card.append(photo(item.image, item.alt, "lab-photo-image"));
      const caption = node("figcaption", "lab-photo-caption");
      if (text(item.date)) caption.append(node("span", "news-date", item.date));
      caption.append(node("p", "", item.caption));
      if (safeLink(item.url)) caption.append(link(item.url, "Read more", "tool-link"));
      card.append(caption);
      return card;
    });
    gallery.replaceChildren(...cards);
    gallery.hidden = cards.length === 0;
    // The gallery arrives after the browser initially tries to follow the URL fragment.
    const targetId = typeof window !== "undefined" ? window.location.hash.slice(1) : "";
    const target = cards.find(card => card.id === targetId);
    if (target) {
      target.className += " lab-photo-selected";
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
    const galleryStatus = document.getElementById("gallery-status");
    if (galleryStatus) {
      galleryStatus.textContent = cards.length ? "" : "New photos from the lab will appear here.";
      galleryStatus.hidden = cards.length > 0;
    }
  };
  const load = async (file, render) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`content/${file}.json`, { cache: "no-cache", signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      render(await response.json());
    } catch (error) {
      // Preserve the readable HTML fallback if a content request fails.
      console.warn(`Could not load ${file} content; keeping the page fallback.`, error);
      const galleryStatus = document.getElementById("gallery-status");
      if (file === "lab" && galleryStatus) galleryStatus.textContent = "Photos could not be loaded. Please refresh the page to try again.";
    } finally { clearTimeout(timer); }
  };
  void Promise.all([
    document.querySelector(".tool-grid") && load("tools", renderTools),
    document.querySelector(".games-grid") && load("games", data => renderTools(data, ".games-grid")),
    (document.querySelector(".news-list") || document.getElementById("latest-news-preview")) && load("news", renderNews),
    document.querySelector(".people-grid") && load("people", renderPeople),
    document.getElementById("lab-gallery") && load("lab", renderGallery)
  ]);
})();
