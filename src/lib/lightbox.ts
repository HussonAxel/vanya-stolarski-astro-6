type LightboxDetail = {
  label: string;
  value: string;
};

const isTriggerVisible = (element: HTMLElement): boolean => {
  if (element.hidden || element.style.display === "none") return false;
  return element.getClientRects().length > 0;
};

export const bindLightboxes = () => {
  document.querySelectorAll<HTMLDialogElement>("[data-lightbox-dialog]").forEach((dialog) => {
    if (dialog.dataset.bound === "true") return;
    dialog.dataset.bound = "true";

    const id = dialog.dataset.lightboxDialog;
    if (!id) return;

    const imageEl = dialog.querySelector<HTMLImageElement>("[data-lightbox-image]");
    const counterEl = dialog.querySelector<HTMLElement>("[data-lightbox-counter]");
    const eyebrowEl = dialog.querySelector<HTMLElement>("[data-lightbox-eyebrow]");
    const badgeEl = dialog.querySelector<HTMLElement>("[data-lightbox-badge]");
    const titleEl = dialog.querySelector<HTMLElement>("[data-lightbox-title]");
    const subtitleEl = dialog.querySelector<HTMLElement>("[data-lightbox-subtitle]");
    const descEl = dialog.querySelector<HTMLElement>("[data-lightbox-description]");
    const detailsBox = dialog.querySelector<HTMLElement>("[data-lightbox-details-box]");
    const detailsList = dialog.querySelector<HTMLDListElement>("[data-lightbox-details]");
    const actionsBox = dialog.querySelector<HTMLElement>("[data-lightbox-actions]");
    const linkEl = dialog.querySelector<HTMLAnchorElement>("[data-lightbox-link]");
    const closeBtn = dialog.querySelector<HTMLButtonElement>("[data-lightbox-close]");
    const prevBtn = dialog.querySelector<HTMLButtonElement>("[data-lightbox-prev]");
    const nextBtn = dialog.querySelector<HTMLButtonElement>("[data-lightbox-next]");

    let activeTriggers: HTMLElement[] = [];
    let currentIndex = -1;
    let lastTrigger: HTMLElement | null = null;
    let renderToken = 0;

    const getVisibleTriggers = () =>
      Array.from(
        document.querySelectorAll<HTMLElement>(`[data-lightbox-trigger="${id}"]`),
      ).filter(isTriggerVisible);

    const render = (index: number) => {
      const trigger = activeTriggers[index];
      if (!trigger || !imageEl) return;

      currentIndex = index;
      const token = ++renderToken;
      const total = activeTriggers.length;
      const hasMultiple = total > 1;

      if (counterEl) {
        counterEl.textContent = `${index + 1} / ${total}`;
        counterEl.classList.toggle("hidden", !hasMultiple);
      }
      if (prevBtn) prevBtn.classList.toggle("hidden", !hasMultiple);
      if (nextBtn) nextBtn.classList.toggle("hidden", !hasMultiple);

      // Progressive swap: show already-decoded thumbnail immediately, then upgrade to HD.
      const fullSrc = trigger.dataset.lightboxImage ?? "";
      const thumb = trigger.querySelector("img");
      if (thumb?.complete && thumb.naturalWidth > 0) {
        imageEl.style.opacity = "";
        imageEl.src = thumb.currentSrc;
      } else {
        imageEl.style.opacity = "0";
        imageEl.src = fullSrc;
      }

      if (fullSrc && imageEl.src !== fullSrc) {
        const loader = new Image();
        loader.src = fullSrc;
        loader
          .decode()
          .then(() => {
            if (renderToken === token) {
              imageEl.src = fullSrc;
              imageEl.style.opacity = "";
            }
          })
          .catch(() => {
            if (renderToken === token) {
              imageEl.style.opacity = "";
            }
          });
      }

      imageEl.alt = trigger.dataset.lightboxAlt ?? "";

      const width = Number(trigger.dataset.lightboxWidth ?? 0);
      const height = Number(trigger.dataset.lightboxHeight ?? 0);
      if (width && height) {
        imageEl.width = width;
        imageEl.height = height;
      } else {
        imageEl.removeAttribute("width");
        imageEl.removeAttribute("height");
      }

      if (eyebrowEl) {
        const eyebrow = trigger.dataset.lightboxEyebrow ?? "";
        eyebrowEl.textContent = eyebrow;
        eyebrowEl.classList.toggle("hidden", !eyebrow);
      }

      if (badgeEl) {
        const badge = trigger.dataset.lightboxBadge ?? "";
        badgeEl.textContent = badge;
        badgeEl.classList.toggle("hidden", !badge);
      }

      if (titleEl) titleEl.textContent = trigger.dataset.lightboxTitle ?? "";

      if (subtitleEl) {
        const subtitle = trigger.dataset.lightboxSubtitle ?? "";
        subtitleEl.textContent = subtitle;
        subtitleEl.classList.toggle("hidden", !subtitle);
      }

      if (descEl) {
        const description = trigger.dataset.lightboxDescription ?? "";
        descEl.textContent = description;
        descEl.classList.toggle("hidden", !description);
      }

      if (detailsBox && detailsList) {
        let details: LightboxDetail[] = [];
        try {
          const parsed = JSON.parse(trigger.dataset.lightboxDetails ?? "[]");
          if (Array.isArray(parsed)) {
            details = parsed.filter(
              (entry): entry is LightboxDetail =>
                Boolean(entry && entry.label && entry.value),
            );
          }
        } catch {
          details = [];
        }

        detailsList.replaceChildren();
        details.forEach((detail) => {
          const wrapper = document.createElement("div");
          wrapper.className = "space-y-1";

          const dt = document.createElement("dt");
          dt.className =
            "font-sans text-[10px] font-bold tracking-[0.22em] text-ink/72 uppercase";
          dt.textContent = detail.label;

          const dd = document.createElement("dd");
          dd.className = "font-serif text-[1.45rem] leading-tight text-ink break-words";
          dd.textContent = detail.value;

          wrapper.append(dt, dd);
          detailsList.append(wrapper);
        });

        detailsBox.classList.toggle("hidden", details.length === 0);
      }

      if (actionsBox && linkEl) {
        const href = trigger.dataset.lightboxLinkHref ?? "";
        const label = trigger.dataset.lightboxLinkLabel ?? "Voir le roman";
        linkEl.href = href || "#";
        linkEl.textContent = label;
        actionsBox.classList.toggle("hidden", !href);
        actionsBox.classList.toggle("flex", Boolean(href));
      }
    };

    const move = (delta: number) => {
      if (activeTriggers.length <= 1) return;
      const next = (currentIndex + delta + activeTriggers.length) % activeTriggers.length;
      render(next);
    };

    const openFor = (trigger: HTMLElement) => {
      const group = trigger.closest("[data-lightbox-group]");
      activeTriggers = group
        ? Array.from(group.querySelectorAll<HTMLElement>(`[data-lightbox-trigger="${id}"]`))
        : getVisibleTriggers();
      const index = activeTriggers.indexOf(trigger);
      if (index === -1) return;

      lastTrigger = trigger;
      render(index);
      if (!dialog.open) {
        dialog.showModal();
      }
    };

    document.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const trigger = event.target.closest<HTMLElement>(`[data-lightbox-trigger="${id}"]`);
      if (!trigger) return;
      openFor(trigger);
    });

    imageEl?.addEventListener("load", () => {
      imageEl.style.opacity = "";
    });

    closeBtn?.addEventListener("click", () => dialog.close());
    prevBtn?.addEventListener("click", () => move(-1));
    nextBtn?.addEventListener("click", () => move(1));

    // Close on backdrop click (when clicking the dialog surface outside its inner box).
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });

    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      }
    });

    dialog.addEventListener("close", () => {
      if (lastTrigger?.isConnected) {
        const selected = activeTriggers[currentIndex];
        if (selected && lastTrigger.closest("[data-lightbox-group]")) {
          selected.dispatchEvent(new Event("lightbox-select"));
          selected.focus({ preventScroll: true });
        } else {
          lastTrigger.focus();
        }
      }
    });
  });
};
