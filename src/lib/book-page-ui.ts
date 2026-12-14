type CTAViewModel = {
  label: string;
  href: string;
  kind: "primary" | "secondary" | "ghost";
  icon: "external" | "download" | "play";
  external?: boolean;
  download?: boolean;
};

type BookEditionViewModel = {
  id: string;
  label: string;
  meta: {
    format?: string;
    price?: string;
    pages?: number;
    isbn?: string;
    releaseDate?: string;
    status?: string;
  };
  content: {
    hook?: string;
    description?: string;
  };
  ctas: CTAViewModel[];
};

const iconMarkup = {
  external:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>',
  download:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"></path><path d="m7 10 5 5 5-5"></path><path d="M5 21h14"></path></svg>',
  play:
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6v12l10-6z"></path></svg>',
};

const ctaClassNames: Record<CTAViewModel["kind"], string> = {
  primary:
    "inline-flex items-center justify-center gap-2.5 rounded-lg bg-forest px-5 py-3.5 font-sans text-[10px] font-bold tracking-[0.22em] text-paper uppercase transition-all duration-300 hover:bg-forest-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
  secondary:
    "inline-flex items-center justify-center gap-2.5 rounded-lg border border-paper/18 bg-transparent px-5 py-3.5 font-sans text-[10px] font-bold tracking-[0.22em] text-paper uppercase transition-all duration-300 hover:border-paper hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
  ghost:
    "inline-flex items-center justify-center gap-2.5 rounded-lg border border-paper/18 bg-transparent px-5 py-3.5 font-sans text-[10px] font-bold tracking-[0.22em] text-paper uppercase transition-all duration-300 hover:border-paper hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
};

const setText = (root: HTMLElement, selector: string, value?: string) => {
  root.querySelectorAll(selector).forEach((node) => {
    node.textContent = value ?? "";
  });
};

const renderCtas = (container: HTMLElement, ctas: CTAViewModel[]) => {
  container.replaceChildren();

  if (ctas.length === 0) {
    container.classList.add("hidden");
    return;
  }

  container.classList.remove("hidden");

  ctas.forEach((cta) => {
    const anchor = document.createElement("a");
    anchor.href = cta.href;
    anchor.className = ctaClassNames[cta.kind];

    if (cta.external) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }

    if (cta.download) {
      anchor.setAttribute("download", "");
    }

    anchor.append(document.createTextNode(cta.label));
    anchor.insertAdjacentHTML("beforeend", iconMarkup[cta.icon]);
    container.append(anchor);
  });
};

export const bindEditionPanels = () => {
  document.querySelectorAll<HTMLElement>("[data-edition-panel]").forEach((panel) => {
    if (panel.dataset.bound === "true") return;
    panel.dataset.bound = "true";

    const editions = JSON.parse(panel.dataset.editions ?? "[]") as BookEditionViewModel[];
    if (!Array.isArray(editions) || editions.length <= 1) return;

    const heroGrid = panel.parentElement;
    const gallery = heroGrid?.querySelector<HTMLElement>("[data-gallery]");
    const linksContainer = panel.querySelector<HTMLElement>("[data-edition-links]");
    if (!linksContainer || !gallery) return;

    const applyEdition = (index: number) => {
      const edition = editions[index] ?? editions[0];
      if (!edition) return;

      setText(panel, "[data-edition-hook]", edition.content.hook);
      setText(panel, "[data-edition-description]", edition.content.description);
      setText(panel, "[data-edition-format]", edition.meta.format);
      setText(panel, "[data-edition-release]", edition.meta.releaseDate);

      const pagesCopy = panel.querySelector<HTMLElement>("[data-edition-pages-copy]");
      const pagesSeparatorBefore = panel.querySelector<HTMLElement>(
        "[data-edition-pages-separator-before]",
      );
      const pagesSeparatorAfter = panel.querySelector<HTMLElement>(
        "[data-edition-pages-separator-after]",
      );
      const hasPages = edition.meta.pages !== undefined && edition.meta.pages !== null;

      if (pagesCopy) {
        pagesCopy.textContent = hasPages ? `${edition.meta.pages} pages` : "";
        pagesCopy.classList.toggle("hidden", !hasPages);
      }
      pagesSeparatorBefore?.classList.toggle("hidden", !hasPages);
      pagesSeparatorAfter?.classList.toggle("hidden", !hasPages);

      renderCtas(linksContainer, edition.ctas);
    };

    gallery.addEventListener("book-gallery:change", (event) => {
      if (!(event instanceof CustomEvent)) return;
      applyEdition(Number(event.detail?.index ?? 0));
    });
  });
};
