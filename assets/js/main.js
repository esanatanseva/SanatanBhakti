(() => {
  const depth = Number(document.body.dataset.depth || 0);
  const base = depth ? "../" : "";
  const navItems = [
    ["Home", "index.html"],
    ["Puja Vidhi", "puja/index.html"],
    ["Shloka & Mantra", "library/index.html"],
    ["Bhajan", "bhajan/index.html"],
    ["Gallery", "gallery/index.html"],
    ["Enquiry", "enquiry/index.html"]
  ];
  const nav = document.querySelector(".site-nav");
  if (nav) {
    nav.innerHTML = navItems.map(([label, href]) => `<a href="${base}${href}">${label}</a>`).join("");
    const current = location.pathname.replace(/\/+$/, "");
    nav.querySelectorAll("a").forEach(a => {
      const target = new URL(a.href, location.href).pathname.replace(/\/+$/, "");
      if (target === current || (a.textContent === "Puja Vidhi" && (current.endsWith("/puja/satyanarayan-puja.html") || current.endsWith("/puja/rudrabhishek-puja.html") || current.endsWith("/puja/sunderkand.html") || current.endsWith("/puja/ramanavami.html") || current.endsWith("/puja/grihpraveshpuja.html")))) a.setAttribute("aria-current", "page");
    });
  }
  document.querySelectorAll("[data-year]").forEach(el => el.textContent = new Date().getFullYear());

  const toggle = document.querySelector(".menu-toggle");
  if (toggle && nav) toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "✕" : "☰";
  });

  document.querySelectorAll("[data-pdf-fullscreen]").forEach(button => {
    button.addEventListener("click", async () => {
      const viewer = document.getElementById(button.getAttribute("aria-controls"));
      const status = document.querySelector("[data-pdf-status]");
      if (!viewer || typeof viewer.requestFullscreen !== "function") {
        status.textContent = "पूर्ण स्क्रीन सुविधा उपलब्ध नहीं है। PDF को नए टैब में खोलें।";
        return;
      }
      try {
        await viewer.requestFullscreen();
      } catch (error) {
        console.error("Could not open the PDF viewer in fullscreen mode.", error);
        status.textContent = "पूर्ण स्क्रीन नहीं खुल सकी। PDF को नए टैब में खोलें।";
      }
    });
  });

  document.querySelectorAll("[data-search-form]").forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const query = new FormData(form).get("q").toString().trim();
      const localList = document.querySelector(".searchable-list");
      if (localList) {
        filterList(query);
      } else {
        location.href = `${base}puja/index.html?q=${encodeURIComponent(query)}`;
      }
    });
  });

  function filterList(query) {
    const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const deityGroups = document.querySelectorAll(".deity-accordion");
    if (deityGroups.length) {
      const entries = document.querySelectorAll(".text-accordion.searchable-item");
      entries.forEach(item => {
        const text = `${item.textContent} ${item.dataset.search || ""}`.toLocaleLowerCase();
        item.hidden = !terms.every(term => text.includes(term));
      });
      deityGroups.forEach(group => {
        const title = group.querySelector("summary");
        const text = `${title ? title.textContent : ""} ${group.dataset.search || ""}`.toLocaleLowerCase();
        const titleMatches = terms.every(term => text.includes(term));
        const entryMatches = Array.from(group.querySelectorAll(".text-accordion.searchable-item")).some(item => !item.hidden);
        group.hidden = terms.length > 0 && !titleMatches && !entryMatches;
        if (terms.length && !group.hidden) group.open = true;
      });
      const empty = document.querySelector("[data-empty-state]");
      if (empty) empty.hidden = terms.length === 0 || !Array.from(deityGroups).every(group => group.hidden);
      return;
    }

    let count = 0;
    document.querySelectorAll(".searchable-item").forEach(item => {
      const text = `${item.textContent} ${item.dataset.search || ""}`.toLocaleLowerCase();
      const matches = terms.every(term => text.includes(term));
      item.hidden = !matches;
      if (matches) count++;
    });
    const empty = document.querySelector("[data-empty-state]");
    if (empty) empty.hidden = count !== 0;
  }
  const query = new URLSearchParams(location.search).get("q");
  if (query && document.querySelector(".searchable-list")) {
    const input = document.querySelector("[data-search-form] input[name=q]");
    if (input) input.value = query;
    filterList(query);
  }

  function openHashAccordion() {
    if (!location.hash) return;
    const target = document.querySelector(location.hash);
    if (!target) return;
    let parent = target.parentElement;
    while (parent) {
      if (parent.matches("details")) parent.open = true;
      parent = parent.parentElement;
    }
    target.open = true;
  }
  openHashAccordion();
  window.addEventListener("hashchange", openHashAccordion);

  const enquiry = document.querySelector("#enquiry-form");
  const enquiryStatus = document.querySelector("#form-status");
  if (enquiry && enquiryStatus) {
    enquiryStatus.hidden = true;
    enquiryStatus.tabIndex = -1;

    const showEnquiryStatus = (message, state) => {
      enquiryStatus.textContent = message;
      enquiryStatus.hidden = false;
      enquiryStatus.classList.remove("form-status-success", "form-status-error");
      enquiryStatus.classList.add(`form-status-${state}`);
      enquiryStatus.focus({ preventScroll: true });
      enquiryStatus.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center"
      });
    };

    if (new URLSearchParams(location.search).get("submitted") === "1") {
      showEnquiryStatus("Your enquiry has been submitted successfully. The SanatanBhakti Team will get back to you soon.", "success");
    }

    enquiry.addEventListener("submit", async event => {
      event.preventDefault();
      if (!enquiry.reportValidity()) return;

      const submitButton = enquiry.querySelector('button[type="submit"]');
      const originalButtonText = submitButton ? submitButton.textContent : "";
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Sending...";
      }

      const formData = new FormData(enquiry);
      formData.delete("redirect");
      const payload = {};
      for (const [key, value] of formData.entries()) payload[key] = value;

      try {
        const response = await fetch(enquiry.action, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify(payload)
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          console.error("Web3Forms submission failed:", result);
          showEnquiryStatus("We couldn't send your enquiry. Please try again or email esanatanseva@gmail.com.", "error");
          return;
        }

        enquiry.reset();
        showEnquiryStatus("Your enquiry has been submitted successfully. The SanatanBhakti Team will get back to you soon.", "success");
      } catch (error) {
        console.error("Web3Forms request failed:", error);
        showEnquiryStatus("We couldn't send your enquiry. Please try again or email esanatanseva@gmail.com.", "error");
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = originalButtonText;
        }
      }
    });
  }
})();