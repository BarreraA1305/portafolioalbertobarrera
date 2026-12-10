/* ==========================================================
   PORTAFOLIO & CO. · Lógica de la interfaz
   Pestañas, búsqueda, detalle, descarga de PDF y carrito.
   Solo lee el contenido de window.PORTAFOLIO (js/data.js).
   ========================================================== */

(function () {
  "use strict";

  var DATA = window.PORTAFOLIO || {};
  var ADAS = Array.isArray(DATA.adas) ? DATA.adas.slice() : [];
  var UNIDADES = Array.isArray(DATA.unidades) ? DATA.unidades : [];
  var REFERENCIAS = Array.isArray(DATA.referencias) ? DATA.referencias : [];
  var TAB_IDS = ["inicio", "portada", "resumen", "adas", "conclusion"];
  var STORAGE_CART = "portafolio.cart.v2";

  var state = {
    tab: "inicio",
    search: "",
    unit: "all",
    cart: [],
    hero: 0,
    modalId: null,
    previousFocus: null,
    toastTimer: null
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(value) {
    return escapeHTML(value);
  }

  function hasPlaceholder(value) {
    return /\[COMPLETAR/i.test(String(value || ""));
  }

  function inlineHTML(value, fallback) {
    var text = value == null ? "" : String(value).trim();
    if (!text) {
      return '<span class="pendiente">[COMPLETAR: ' + escapeHTML(fallback || "dato pendiente") + "]</span>";
    }
    return escapeHTML(text).replace(/\[COMPLETAR:[^\]]*\]/g, function (match) {
      return '<span class="pendiente">' + match + "</span>";
    });
  }

  function textHTML(value, fallback) {
    var text = value == null ? "" : String(value).trim();
    if (!text) {
      return "<p>" + inlineHTML("", fallback) + "</p>";
    }
    return escapeHTML(text)
      .split(/\n\s*\n/)
      .map(function (paragraph) {
        var html = paragraph
          .replace(/\[COMPLETAR:[^\]]*\]/g, function (match) {
            return '<span class="pendiente">' + match + "</span>";
          })
          .replace(/\n/g, "<br>");
        return "<p>" + html + "</p>";
      })
      .join("");
  }

  function unitById(id) {
    for (var i = 0; i < UNIDADES.length; i += 1) {
      if (UNIDADES[i].id === id) return UNIDADES[i];
    }
    return null;
  }

  function unitName(id) {
    var unit = unitById(id);
    return unit ? unit.nombre : "Unidad";
  }

  function unitShortName(id) {
    var unit = unitById(id);
    if (!unit) return "Unidad";
    var match = String(unit.nombre).match(/^Unidad\s+\d+/i);
    return match ? match[0] : unit.nombre;
  }

  function adaById(id) {
    for (var i = 0; i < ADAS.length; i += 1) {
      if (ADAS[i].id === id) return ADAS[i];
    }
    return null;
  }

  function adaBadge(ada) {
    return String(ada.numero) === "Participación" ? "Participación" : "ADA " + ada.numero;
  }

  function adaShort(ada) {
    return String(ada.numero) === "Participación" ? "P" : String(ada.numero);
  }

  function plural(n, singular, pluralForm) {
    return n === 1 ? singular : pluralForm;
  }

  function numberValue(ada) {
    if (String(ada.numero) === "Participación") return 11;
    var n = parseInt(ada.numero, 10);
    return isNaN(n) ? 99 : n;
  }

  function pdfFileName(ada) {
    return (adaBadge(ada) + " - " + ada.nombre)
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim() + ".pdf";
  }

  function pdfLinkHTML(ada, className) {
    if (!ada.pdf) return "";
    return (
      '<a class="' + className + '" href="' + escapeAttr(ada.pdf) + '" download="' + escapeAttr(pdfFileName(ada)) + '" target="_blank" rel="noopener" aria-label="' + escapeAttr("Descargar el PDF de la " + adaBadge(ada) + ": " + ada.nombre) + '">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-download"></use></svg>' +
        "<span>Descargar PDF</span>" +
      "</a>"
    );
  }

  function reduceMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function scrollToRefs() {
    var target = $("#referencias");
    if (target) {
      target.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
    }
  }

  /* ------------------------- Persistencia ------------------------- */

  function loadStored() {
    try {
      var cart = JSON.parse(window.localStorage.getItem(STORAGE_CART) || "[]");
      if (Array.isArray(cart)) {
        state.cart = cart.filter(function (id) {
          return !!adaById(id);
        });
      }
    } catch (error) {
      state.cart = [];
    }

    state.cart = state.cart.filter(function (id, index, arr) {
      return arr.indexOf(id) === index;
    });
  }

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_CART, JSON.stringify(state.cart));
    } catch (error) {
      /* Si localStorage falla, el carrito sigue funcionando en memoria. */
    }
  }

  /* ------------------------- Portada ------------------------- */

  function barcodeSVG(seed) {
    var text = String(seed || "UADY2026");
    var hash = 2166136261;
    for (var c = 0; c < text.length; c += 1) {
      hash = Math.imul(hash ^ text.charCodeAt(c), 16777619) >>> 0;
    }
    var x = 4;
    var bars = "";
    for (var i = 0; i < 46; i += 1) {
      hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
      var width = 1 + (hash % 3);
      var gap = 1 + ((hash >>> 3) % 2);
      if (i % 9 !== 4) {
        bars += '<rect x="' + x + '" y="0" width="' + width + '" height="72"></rect>';
      }
      x += width + gap;
    }
    return (
      '<svg viewBox="0 0 ' + x + ' 72" preserveAspectRatio="none" fill="currentColor" role="img" aria-label="Código de barras decorativo con la matrícula">' +
      bars +
      "</svg>"
    );
  }

  function renderPortada() {
    var p = DATA.portada || {};
    var facultad = $("#portada-facultad");
    var actividad = $("#portada-actividad");
    var titulo = $("#portada-titulo");
    var datos = $("#portada-datos");
    if (!facultad || !titulo || !datos) return;

    var marca = String(p.marca || "Portafolio").trim() || "Portafolio";
    var logoMarca = $("#logo-marca");
    var footerMarca = $("#footer-marca");
    var logo = $("#logo");
    if (logoMarca) logoMarca.textContent = marca;
    if (footerMarca) footerMarca.textContent = marca;
    if (logo) logo.setAttribute("aria-label", marca + " & Co., ir al inicio");

    var topbar = $("#topbar-info");
    if (topbar) {
      topbar.innerHTML = "UADY · " + inlineHTML(p.facultad, "facultad") + " · Curso " + inlineHTML(p.curso, "curso");
    }
    var footerFacultad = $("#footer-facultad");
    if (footerFacultad) footerFacultad.innerHTML = inlineHTML(p.facultad, "facultad");

    facultad.innerHTML = inlineHTML(p.facultad, "facultad");
    actividad.innerHTML = inlineHTML(p.actividad, "actividad");
    titulo.innerHTML = inlineHTML(p.titulo, "título del proyecto");

    var rows = [
      ["Nombre", p.nombre],
      ["Matrícula", p.matricula],
      ["Profesor", p.profesor],
      ["Curso", p.curso],
      ["Módulo", p.modulo],
      ["Actividad", p.actividad],
      ["Fecha de entrega", p.fecha]
    ];

    if (Array.isArray(p.equipo) && p.equipo.length) {
      rows.push(["Equipo", p.equipo.join(" · ")]);
    } else if (typeof p.equipo === "string" && p.equipo.trim()) {
      rows.push(["Equipo", p.equipo]);
    }

    datos.innerHTML = rows
      .map(function (row) {
        return "<div><dt>" + escapeHTML(row[0]) + "</dt><dd>" + inlineHTML(row[1], row[0].toLowerCase()) + "</dd></div>";
      })
      .join("");

    var barcode = $("#barcode");
    var barcodeText = $("#barcode-text");
    if (barcode) barcode.innerHTML = barcodeSVG(p.matricula && !hasPlaceholder(p.matricula) ? p.matricula : "UADY2026");
    if (barcodeText) {
      barcodeText.textContent = p.matricula && !hasPlaceholder(p.matricula) ? p.matricula : "UADY · 2026";
    }
  }

  /* ------------------------- Inicio ------------------------- */

  function renderExplore() {
    var list = $("#explore-list");
    if (!list) return;

    list.innerHTML = UNIDADES.map(function (unit, index) {
      var adas = ADAS.filter(function (ada) {
        return ada.unidad === unit.id;
      });
      var open = index === 0;
      var icon = unit.icono === "tienda" ? "i-store" : unit.icono === "persona" ? "i-person" : "i-route";

      var sub = adas
        .map(function (ada) {
          return (
            "<li>" +
              '<button type="button" data-action="open-ada" data-id="' + escapeAttr(ada.id) + '">' +
                '<span class="num">' + escapeHTML(adaShort(ada)) + "</span>" +
                "<span>" + escapeHTML(ada.nombre) + "</span>" +
              "</button>" +
            "</li>"
          );
        })
        .join("");

      return (
        '<li class="cat' + (open ? " is-open" : "") + '">' +
          '<button type="button" class="cat-btn" data-action="toggle-unit" data-unit="' + escapeAttr(unit.id) + '" aria-expanded="' + String(open) + '">' +
            '<svg class="icon cat-icon" aria-hidden="true"><use href="#' + icon + '"></use></svg>' +
            '<span class="cat-name">' + escapeHTML(unit.nombre) + "</span>" +
            '<svg class="icon cat-arrow" aria-hidden="true"><use href="#i-chevron-down"></use></svg>' +
          "</button>" +
          '<ul class="cat-sub"' + (open ? "" : " hidden") + ">" + sub + "</ul>" +
        "</li>"
      );
    }).join("");

    $$("[data-bind='ada-count']").forEach(function (node) {
      node.textContent = String(ADAS.length);
    });
    $$("[data-bind='unit-count']").forEach(function (node) {
      node.textContent = String(UNIDADES.length);
    });
  }

  function updateHero(index) {
    var slides = $$(".hero-slide");
    var dots = $$(".hero-dot");
    if (!slides.length) return;
    state.hero = (index + slides.length) % slides.length;

    slides.forEach(function (slide, i) {
      var active = i === state.hero;
      slide.hidden = !active;
      slide.classList.toggle("is-active", active);
    });
    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === state.hero);
      if (i === state.hero) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });
  }

  function cardHTML(ada) {
    var preview = ada.preview ? String(ada.preview) : "";
    return (
      '<article class="product-card" data-id="' + escapeAttr(ada.id) + '">' +
        '<div class="card-media media-' + escapeAttr(ada.unidad) + (preview ? " has-media" : "") + '">' +
          (preview
            ? '<img class="card-img" src="' + escapeAttr(preview) + '" alt="' + escapeAttr("Primera diapositiva de la " + adaBadge(ada) + ": " + ada.nombre) + '" loading="lazy" decoding="async">'
            : "") +
          '<span class="card-badge">' + escapeHTML(adaBadge(ada)) + "</span>" +
          '<span class="card-num" aria-hidden="true">' + escapeHTML(adaShort(ada)) + "</span>" +
        "</div>" +
        '<div class="card-body">' +
          '<p class="card-cat">' + escapeHTML(unitShortName(ada.unidad)) + "</p>" +
          '<h3 class="card-title">' + escapeHTML(ada.nombre) + "</h3>" +
          '<p class="card-meta">' + escapeHTML(ada.etiqueta || "") + "</p>" +
          '<div class="card-actions">' +
            '<button type="button" class="btn btn-sm btn-primary" data-action="detail" data-id="' + escapeAttr(ada.id) + '">Ver detalle</button>' +
            pdfLinkHTML(ada, "btn btn-sm btn-outline") +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function renderBest() {
    var rail = $("#best-rail");
    if (!rail) return;
    var scroll = rail.scrollLeft;
    var items = ADAS.slice().sort(function (a, b) {
      return numberValue(a) - numberValue(b);
    });
    rail.innerHTML = items.map(cardHTML).join("");
    rail.scrollLeft = scroll;
  }

  function renderUnitFilter() {
    var list = $("#unit-filter");
    if (!list) return;

    var items = [{ id: "all", nombre: "Todas las unidades", count: ADAS.length }].concat(
      UNIDADES.map(function (unit) {
        return {
          id: unit.id,
          nombre: unit.nombre,
          count: ADAS.filter(function (ada) {
            return ada.unidad === unit.id;
          }).length
        };
      })
    );

    list.innerHTML = items
      .map(function (item) {
        var active = state.unit === item.id;
        return (
          "<li>" +
            '<button type="button" data-action="filter-unit" data-unit="' + escapeAttr(item.id) + '"' + (active ? ' class="is-active" aria-pressed="true"' : ' aria-pressed="false"') + ">" +
              "<span>" + escapeHTML(item.nombre) + "</span>" +
              '<span class="filter-count">' + item.count + "</span>" +
            "</button>" +
          "</li>"
        );
      })
      .join("");
  }

  function getFilteredAdas() {
    var query = state.search.trim().toLowerCase();
    var list = ADAS.filter(function (ada) {
      var unitOK = state.unit === "all" || ada.unidad === state.unit;
      var text = [ada.nombre, ada.etiqueta, unitName(ada.unidad), adaBadge(ada)].join(" ").toLowerCase();
      var searchOK = !query || text.indexOf(query) !== -1;
      return unitOK && searchOK;
    });

    list.sort(function (a, b) {
      return numberValue(a) - numberValue(b);
    });

    return list;
  }

  function emptyStateHTML() {
    var message = state.search
      ? "No encontramos actividades con “" + escapeHTML(state.search) + "”. Prueba con otra palabra."
      : "No hay actividades en esta unidad.";
    return (
      '<div class="empty-state">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-search"></use></svg>' +
        "<p>" + message + "</p>" +
        '<button type="button" class="btn btn-outline btn-sm" data-action="clear-filters">Ver todas</button>' +
      "</div>"
    );
  }

  function renderAdas() {
    var grid = $("#ada-grid");
    if (!grid) return;
    var list = getFilteredAdas();
    var count = $("#results-count");

    grid.innerHTML = list.length ? list.map(cardHTML).join("") : emptyStateHTML();
    if (count) {
      count.textContent = list.length + " " + plural(list.length, "actividad", "actividades");
    }
  }

  function clearFilters() {
    state.search = "";
    state.unit = "all";
    var input = $("#search-input");
    if (input) input.value = "";
    renderUnitFilter();
    renderAdas();
  }

  /* ------------------------- Resumen y conclusión ------------------------- */

  function renderResumen() {
    var text = $("#resumen-texto");
    if (text) text.innerHTML = textHTML(DATA.resumen, "una cuartilla: propósito del portafolio y principales logros");

    var statAdas = $("#stat-adas");
    var statUnidades = $("#stat-unidades");
    var statRefs = $("#stat-referencias");
    if (statAdas) statAdas.textContent = String(ADAS.length);
    if (statUnidades) statUnidades.textContent = String(UNIDADES.length);
    if (statRefs) statRefs.textContent = String(REFERENCIAS.length);
  }

  function referenceHTML(reference) {
    var html = escapeHTML(reference);
    html = html.replace(/\[COMPLETAR:[^\]]*\]/g, function (match) {
      return '<span class="pendiente">' + match + "</span>";
    });
    html = html.replace(/(https?:\/\/[^\s<]+)/g, function (url) {
      return '<a href="' + url + '" target="_blank" rel="noopener">' + url + "</a>";
    });
    return html;
  }

  function renderConclusion() {
    var text = $("#conclusion-texto");
    if (text) text.innerHTML = textHTML(DATA.conclusion, "una cuartilla: aprendizajes más significativos del curso");

    var list = $("#references-list");
    var warning = $("#ref-warning");
    if (list) {
      list.innerHTML = REFERENCIAS.map(function (reference, index) {
        return (
          "<li>" +
            '<span class="ref-num">' + (index + 1) + ".</span>" +
            '<span class="ref-text">' + referenceHTML(reference) + "</span>" +
          "</li>"
        );
      }).join("");
    }
    if (warning) {
      var real = REFERENCIAS.filter(function (reference) {
        return !hasPlaceholder(reference);
      }).length;
      warning.hidden = real >= 5;
    }
  }

  /* ------------------------- Carrito ------------------------- */

  function updateCounts() {
    var cartCount = state.cart.length;
    var cartCountEl = $("#cart-count");
    var cartLabel = $("#cart-total-label");
    var cartButton = $("#cart-toggle");

    if (cartCountEl) cartCountEl.textContent = String(cartCount);
    if (cartLabel) cartLabel.textContent = cartCount + " " + plural(cartCount, "aprendizaje", "aprendizajes");
    if (cartButton) {
      cartButton.setAttribute("aria-label", "Abrir carrito: " + cartCount + " " + plural(cartCount, "aprendizaje", "aprendizajes"));
    }
  }

  function bumpCartCount() {
    var count = $("#cart-count");
    if (!count) return;
    count.classList.remove("bump");
    void count.offsetWidth;
    count.classList.add("bump");
  }

  function syncCartButtons() {
    $$('[data-action="add"], [data-action="remove"]').forEach(function (button) {
      var id = button.getAttribute("data-id");
      var ada = adaById(id);
      if (!ada) return;
      var inCart = state.cart.indexOf(id) !== -1;

      button.setAttribute("data-action", inCart ? "remove" : "add");
      button.classList.toggle("btn-primary", !inCart);
      button.classList.toggle("btn-ghost", inCart);
      button.setAttribute("aria-label", (inCart ? "Quitar del carrito: " : "Agregar al carrito: ") + ada.nombre);
      button.textContent = inCart ? "Quitar del carrito" : "Agregar al carrito";
    });
  }

  function addToCart(id) {
    if (!adaById(id) || state.cart.indexOf(id) !== -1) return;
    state.cart.push(id);
    persist();
    updateCounts();
    syncCartButtons();
    renderCart();
    bumpCartCount();
    var ada = adaById(id);
    showToast(adaBadge(ada) + " agregada al carrito");
  }

  function removeFromCart(id, quiet) {
    var index = state.cart.indexOf(id);
    if (index === -1) return;
    state.cart.splice(index, 1);
    persist();
    updateCounts();
    syncCartButtons();
    renderCart();
    if (!quiet) {
      var ada = adaById(id);
      showToast((ada ? adaBadge(ada) : "Actividad") + " quitada del carrito");
    }
  }

  function clearCart() {
    if (!state.cart.length) return;
    state.cart = [];
    persist();
    updateCounts();
    syncCartButtons();
    renderCart();
    showToast("Carrito vaciado");
  }

  function cartItemHTML(ada) {
    return (
      '<article class="cart-item">' +
        '<div class="cart-item-head">' +
          '<span class="mini-badge">' + escapeHTML(adaBadge(ada)) + "</span>" +
          "<h3>" + escapeHTML(ada.nombre) + "</h3>" +
          '<button type="button" class="icon-btn" data-action="cart-remove" data-id="' + escapeAttr(ada.id) + '" aria-label="' + escapeAttr("Quitar del carrito: " + ada.nombre) + '">' +
            '<svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg>' +
          "</button>" +
        "</div>" +
        '<div class="learning-block">' +
          "<h4>Aprendizaje obtenido</h4>" +
          textHTML(ada.aprendizaje, "aprendizaje obtenido") +
        "</div>" +
        '<details class="cart-extra">' +
          "<summary>Ver los otros apartados</summary>" +
          "<div>" +
            '<div class="mini-section"><h4>En qué consistió</h4>' + textHTML(ada.consistio, "en qué consistió la actividad") + "</div>" +
            '<div class="mini-section"><h4>Dificultades presentadas</h4>' + textHTML(ada.dificultades, "dificultades presentadas") + "</div>" +
            '<div class="mini-section"><h4>Conclusión</h4>' + textHTML(ada.conclusion, "conclusión de la actividad") + "</div>" +
          "</div>" +
        "</details>" +
        pdfLinkHTML(ada, "cart-pdf") +
      "</article>"
    );
  }

  function renderCart() {
    var items = $("#cart-items");
    var empty = $("#cart-empty");
    var foot = $("#cart-foot");
    var total = $("#cart-total");
    var checkout = $("#checkout");
    if (!items) return;

    var adas = state.cart.map(adaById).filter(Boolean);
    items.innerHTML = adas.map(cartItemHTML).join("");
    if (empty) empty.hidden = adas.length > 0;
    if (items) items.hidden = adas.length === 0;
    if (foot) foot.hidden = adas.length === 0;
    if (total) {
      total.textContent = adas.length + " " + plural(adas.length, "aprendizaje", "aprendizajes");
    }
    if (checkout) checkout.disabled = adas.length === 0;
  }

  function shortLearning(text) {
    var plain = String(text || "").replace(/\s+/g, " ").trim();
    if (!plain) return "Aprendizaje pendiente por completar.";
    var match = plain.search(/[.!?](\s|$)/);
    var first = match >= 0 ? plain.slice(0, match + 1) : plain;
    if (first.length > 135) first = first.slice(0, 132).trim() + "…";
    return escapeHTML(first);
  }

  /* ------------------------- Modales y paneles ------------------------- */

  function rememberFocus() {
    state.previousFocus = document.activeElement && document.activeElement.focus ? document.activeElement : null;
  }

  function restoreFocus() {
    if (state.previousFocus && state.previousFocus.isConnected) {
      state.previousFocus.focus();
    }
    state.previousFocus = null;
  }

  function updateBodyLock() {
    var cart = $("#cart-panel");
    var modal = $("#modal");
    var ticket = $("#ticket-modal");
    var open = (cart && !cart.hidden) || (modal && !modal.hidden) || (ticket && !ticket.hidden);
    document.body.classList.toggle("no-scroll", !!open);
  }

  function previewHTML(ada) {
    if (!ada.preview) {
      return '<div class="modal-preview modal-preview--empty">Primera diapositiva no disponible.</div>';
    }
    return (
      '<figure class="modal-preview">' +
        '<img src="' + escapeAttr(ada.preview) + '" alt="' + escapeAttr("Primera diapositiva de la " + adaBadge(ada) + ": " + ada.nombre) + '" loading="lazy">' +
        "<figcaption>Primera diapositiva</figcaption>" +
      "</figure>"
    );
  }

  function modalHTML(ada) {
    var index = ADAS.indexOf(ada);
    var prev = index > 0 ? ADAS[index - 1] : null;
    var next = index < ADAS.length - 1 ? ADAS[index + 1] : null;
    var inCart = state.cart.indexOf(ada.id) !== -1;

    return (
      '<div class="modal-head">' +
        "<div>" +
          '<p class="modal-eyebrow">' + escapeHTML(adaBadge(ada)) + " · " + escapeHTML(unitName(ada.unidad)) + "</p>" +
          '<h2 id="modal-title">' + escapeHTML(ada.nombre) + "</h2>" +
          '<p class="modal-sub">' + escapeHTML(ada.etiqueta || "") + "</p>" +
        "</div>" +
        '<button type="button" class="modal-close" data-action="close-modal" aria-label="Cerrar detalle">' +
          '<svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>' +
        "</button>" +
      "</div>" +
      '<div class="modal-body">' +
        '<div class="modal-main">' +
          '<section class="detail-section"><h3>En qué consistió</h3>' + textHTML(ada.consistio, "en qué consistió la actividad") + "</section>" +
          '<section class="detail-section"><h3>Dificultades presentadas</h3>' + textHTML(ada.dificultades, "dificultades presentadas") + "</section>" +
          '<section class="detail-section"><h3>Aprendizaje obtenido</h3>' + textHTML(ada.aprendizaje, "aprendizaje obtenido") + "</section>" +
          '<section class="detail-section"><h3>Conclusión</h3>' + textHTML(ada.conclusion, "conclusión de la actividad") + "</section>" +
        "</div>" +
        '<aside class="modal-aside">' +
          previewHTML(ada) +
          '<div class="modal-facts">' +
            "<dl>" +
              "<div><dt>Unidad</dt><dd>" + escapeHTML(unitShortName(ada.unidad)) + "</dd></div>" +
              "<div><dt>Tema</dt><dd>" + escapeHTML(ada.etiqueta || "Sin tema") + "</dd></div>" +
            "</dl>" +
          "</div>" +
          pdfLinkHTML(ada, "btn btn-outline btn-block") +
          '<button type="button" class="btn ' + (inCart ? "btn-ghost" : "btn-primary") + '" data-action="' + (inCart ? "remove" : "add") + '" data-id="' + escapeAttr(ada.id) + '">' +
            (inCart ? "Quitar del carrito" : "Agregar al carrito") +
          "</button>" +
        "</aside>" +
      "</div>" +
      '<div class="modal-foot">' +
        '<button type="button" class="btn btn-outline" data-action="prev-ada" data-id="' + escapeAttr(prev ? prev.id : "") + '"' + (prev ? "" : " disabled") + ">" +
          '<svg class="icon" aria-hidden="true"><use href="#i-arrow-left"></use></svg>' +
          '<span class="foot-label">' + escapeHTML(prev ? prev.nombre : "Anterior") + "</span>" +
        "</button>" +
        '<button type="button" class="btn btn-outline" data-action="next-ada" data-id="' + escapeAttr(next ? next.id : "") + '"' + (next ? "" : " disabled") + ">" +
          '<span class="foot-label">' + escapeHTML(next ? next.nombre : "Siguiente") + "</span>" +
          '<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"></use></svg>' +
        "</button>" +
      "</div>"
    );
  }

  function openModal(id) {
    var ada = adaById(id);
    if (!ada) return;
    var modal = $("#modal");
    var card = $("#modal-card");
    if (!modal || !card) return;

    var wasOpen = !modal.hidden;
    if (!wasOpen) rememberFocus();

    state.modalId = id;
    card.innerHTML = modalHTML(ada);
    card.scrollTop = 0;
    modal.hidden = false;
    updateBodyLock();

    var close = $('[data-action="close-modal"]', card);
    if (close) close.focus();
  }

  function closeModal(restore) {
    var modal = $("#modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.modalId = null;
    updateBodyLock();
    if (restore !== false) restoreFocus();
  }

  function openCart() {
    var panel = $("#cart-panel");
    var backdrop = $("#cart-backdrop");
    if (!panel) return;
    rememberFocus();
    renderCart();
    panel.hidden = false;
    if (backdrop) backdrop.hidden = false;
    updateBodyLock();
    var close = $("#cart-close");
    if (close) close.focus();
  }

  function closeCart(restore) {
    var panel = $("#cart-panel");
    var backdrop = $("#cart-backdrop");
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if (backdrop) backdrop.hidden = true;
    updateBodyLock();
    if (restore !== false) restoreFocus();
  }

  function ticketHTML() {
    var p = DATA.portada || {};
    var items = state.cart.map(adaById).filter(Boolean);
    var date = new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    }).format(new Date());
    var student = p.nombre || "Alumno";
    var course = p.curso || "Comercialización y servicio al cliente";

    var rows = items
      .map(function (ada) {
        return (
          '<div class="ticket-item">' +
            '<div class="ticket-item-top"><span>' + escapeHTML(adaBadge(ada) + " · " + ada.nombre) + "</span><span>1</span></div>" +
            '<p class="ticket-item-note">' + shortLearning(ada.aprendizaje) + "</p>" +
          "</div>"
        );
      })
      .join("");

    return (
      '<div class="ticket-brand">' +
        "<strong>PORTAFOLIO &amp; CO.</strong>" +
        "<span>Comercialización y servicio al cliente</span>" +
      "</div>" +
      '<p class="ticket-title" id="ticket-title">Constancia de aprendizajes</p>' +
      '<p class="ticket-meta">' +
        "Cliente: " + escapeHTML(student) + "<br>" +
        "Curso: " + escapeHTML(course) + "<br>" +
        "Fecha: " + escapeHTML(date) +
      "</p>" +
      '<div class="ticket-rule"></div>' +
      '<div class="ticket-row"><span>Actividades</span><span>' + items.length + "</span></div>" +
      '<div class="ticket-rule"></div>' +
      rows +
      '<div class="ticket-total"><span>TOTAL</span><span>' + items.length + " " + plural(items.length, "aprendizaje", "aprendizajes") + "</span></div>" +
      '<p class="ticket-thanks">Gracias por tu visita</p>' +
      '<p class="ticket-code">UADY · INGENIERÍA QUÍMICA · ' + new Date().getFullYear() + "</p>"
    );
  }

  function openTicket() {
    if (!state.cart.length) return;
    var modal = $("#ticket-modal");
    var ticket = $("#ticket");
    if (!modal || !ticket) return;

    state.previousFocus = $("#cart-toggle") || document.activeElement;
    closeCart(false);
    closeModal(false);

    ticket.innerHTML = ticketHTML();
    modal.hidden = false;
    document.body.classList.add("print-ticket");
    updateBodyLock();

    var printButton = $("#ticket-print");
    if (printButton) printButton.focus();
  }

  function closeTicket() {
    var modal = $("#ticket-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("print-ticket");
    updateBodyLock();
    restoreFocus();
  }

  function showToast(message) {
    var toast = $("#toast");
    if (!toast) return;
    window.clearTimeout(state.toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    state.toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 2800);
  }

  /* ------------------------- Navegación ------------------------- */

  function applyTab(tab) {
    if (TAB_IDS.indexOf(tab) === -1) tab = "inicio";
    state.tab = tab;

    $$(".tab-panel").forEach(function (section) {
      section.hidden = section.id !== tab;
    });

    $$(".main-nav a[data-tab]").forEach(function (link) {
      if (link.getAttribute("data-tab") === tab) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    var titles = {
      inicio: "Inicio",
      portada: "Portada",
      resumen: "Resumen",
      adas: "ADAs",
      conclusion: "Conclusión"
    };
    document.title = titles[tab] + " · Portafolio & Co. · Comercialización y servicio al cliente";

    window.scrollTo({ top: 0, behavior: "auto" });

    if (tab === "adas") {
      renderUnitFilter();
      renderAdas();
    } else if (tab === "resumen") {
      renderResumen();
    } else if (tab === "conclusion") {
      renderConclusion();
    }
  }

  function goTab(tab) {
    if (location.hash === "#" + tab) {
      applyTab(tab);
    } else {
      location.hash = tab;
    }
  }

  function navigateToAda(id) {
    var ada = adaById(id);
    if (!ada) return;
    state.search = "";
    state.unit = "all";
    var input = $("#search-input");
    if (input) input.value = "";
    updateCounts();
    closeCart(false);

    if (location.hash !== "#adas") {
      location.hash = "adas";
    }
    applyTab("adas");
    renderUnitFilter();
    renderAdas();
    openModal(id);
  }

  function closeSearch() {
    document.body.classList.remove("search-open");
    var toggle = $("#search-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  function route() {
    var raw = "";
    try {
      raw = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    } catch (error) {
      raw = (location.hash || "").replace(/^#/, "");
    }

    if (raw === "referencias") {
      applyTab("conclusion");
      window.requestAnimationFrame(scrollToRefs);
      return;
    }

    applyTab(TAB_IDS.indexOf(raw) !== -1 ? raw : "inicio");
  }

  /* ------------------------- Eventos ------------------------- */

  function onClick(event) {
    if (event.target.closest('a[href^="#"]')) closeSearch();

    var actionElement = event.target.closest("[data-action]");
    if (actionElement) {
      var action = actionElement.getAttribute("data-action");
      var id = actionElement.getAttribute("data-id");

      if (action === "open-ada" || action === "go-adas" || action === "refs") {
        closeSearch();
      }

      if (action === "detail") {
        event.preventDefault();
        openModal(id);
        return;
      }
      if (action === "open-ada") {
        event.preventDefault();
        navigateToAda(id);
        return;
      }
      if (action === "add") {
        event.preventDefault();
        addToCart(id);
        return;
      }
      if (action === "remove") {
        event.preventDefault();
        removeFromCart(id);
        return;
      }
      if (action === "cart-remove") {
        event.preventDefault();
        removeFromCart(id);
        return;
      }
      if (action === "toggle-unit") {
        var cat = actionElement.closest(".cat");
        if (cat) {
          var isOpen = !cat.classList.contains("is-open");
          cat.classList.toggle("is-open", isOpen);
          actionElement.setAttribute("aria-expanded", String(isOpen));
          var sub = $(".cat-sub", cat);
          if (sub) sub.hidden = !isOpen;
        }
        return;
      }
      if (action === "filter-unit") {
        state.unit = actionElement.getAttribute("data-unit");
        renderUnitFilter();
        renderAdas();
        return;
      }
      if (action === "clear-filters") {
        clearFilters();
        return;
      }
      if (action === "close-cart") {
        closeCart();
        return;
      }
      if (action === "close-modal") {
        closeModal();
        return;
      }
      if (action === "go-adas") {
        closeCart(false);
        goTab("adas");
        return;
      }
      if (action === "prev-ada" || action === "next-ada") {
        if (id) openModal(id);
        return;
      }
      if (action === "refs") {
        event.preventDefault();
        if (location.hash !== "#conclusion") {
          location.hash = "conclusion";
        }
        applyTab("conclusion");
        window.requestAnimationFrame(scrollToRefs);
        return;
      }
    }

    var close = event.target.closest("[data-close]");
    if (close) {
      var which = close.getAttribute("data-close");
      if (which === "modal") closeModal();
      if (which === "ticket") closeTicket();
    }
  }

  function onKeydown(event) {
    if (event.key === "Escape") {
      if (document.body.classList.contains("search-open")) {
        closeSearch();
        return;
      }
      var ticketModal = $("#ticket-modal");
      var modal = $("#modal");
      var cart = $("#cart-panel");
      if (ticketModal && !ticketModal.hidden) {
        closeTicket();
        return;
      }
      if (modal && !modal.hidden) {
        closeModal();
        return;
      }
      if (cart && !cart.hidden) {
        closeCart();
        return;
      }
    }

    if (event.key !== "Tab") return;

    var overlay = null;
    var ticketModal = $("#ticket-modal");
    var modal = $("#modal");
    var cart = $("#cart-panel");
    if (ticketModal && !ticketModal.hidden) overlay = ticketModal;
    else if (modal && !modal.hidden) overlay = modal;
    else if (cart && !cart.hidden) overlay = cart;
    if (!overlay) return;

    var focusables = $$(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      overlay
    ).filter(function (element) {
      return element.offsetParent !== null || element === document.activeElement;
    });

    if (!focusables.length) return;

    var first = focusables[0];
    var last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function bindEvents() {
    var searchToggle = $("#search-toggle");
    if (searchToggle) {
      searchToggle.addEventListener("click", function () {
        var isOpen = !document.body.classList.contains("search-open");
        document.body.classList.toggle("search-open", isOpen);
        searchToggle.setAttribute("aria-expanded", String(isOpen));
        if (isOpen) {
          window.requestAnimationFrame(function () {
            var input = $("#search-input");
            if (input) input.focus();
          });
        }
      });
    }

    var searchInput = $("#search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.search = searchInput.value;
        if (state.search.trim()) {
          state.unit = "all";
        }
        if (state.tab !== "adas") {
          if (location.hash !== "#adas") location.hash = "adas";
          applyTab("adas");
        } else {
          renderUnitFilter();
          renderAdas();
        }
      });
    }

    document.addEventListener("click", function (event) {
      if (!document.body.classList.contains("search-open")) return;
      if (event.target.closest("#header-search") || event.target.closest("#search-toggle")) return;
      closeSearch();
    });

    var exploreToggle = $("#explore-toggle");
    if (exploreToggle) {
      exploreToggle.addEventListener("click", function () {
        var panel = $("#category-panel");
        if (!panel) return;
        var isOpen = !panel.classList.contains("is-open");
        panel.classList.toggle("is-open", isOpen);
        exploreToggle.setAttribute("aria-expanded", String(isOpen));
      });
    }

    var heroPrev = $("#hero-prev");
    var heroNext = $("#hero-next");
    if (heroPrev) heroPrev.addEventListener("click", function () { updateHero(state.hero - 1); });
    if (heroNext) heroNext.addEventListener("click", function () { updateHero(state.hero + 1); });
    $$(".hero-dot").forEach(function (dot, index) {
      dot.addEventListener("click", function () {
        updateHero(index);
      });
    });

    var bestPrev = $("#best-prev");
    var bestNext = $("#best-next");
    function moveRail(direction) {
      var rail = $("#best-rail");
      if (!rail) return;
      rail.scrollBy({
        left: direction * rail.clientWidth * 0.82,
        behavior: reduceMotion() ? "auto" : "smooth"
      });
    }
    if (bestPrev) bestPrev.addEventListener("click", function () { moveRail(-1); });
    if (bestNext) bestNext.addEventListener("click", function () { moveRail(1); });

    var cartToggle = $("#cart-toggle");
    if (cartToggle) cartToggle.addEventListener("click", openCart);

    var cartClose = $("#cart-close");
    if (cartClose) cartClose.addEventListener("click", function () { closeCart(); });

    var cartBackdrop = $("#cart-backdrop");
    if (cartBackdrop) cartBackdrop.addEventListener("click", function () { closeCart(); });

    var clear = $("#clear-cart");
    if (clear) clear.addEventListener("click", clearCart);

    var checkout = $("#checkout");
    if (checkout) checkout.addEventListener("click", openTicket);

    var printButton = $("#ticket-print");
    if (printButton) {
      printButton.addEventListener("click", function () {
        try {
          if (typeof window.print === "function") {
            window.print();
          } else {
            showToast("Usa Ctrl+P o Cmd+P para guardar como PDF.");
          }
        } catch (error) {
          showToast("Usa Ctrl+P o Cmd+P para guardar como PDF.");
        }
      });
    }

    var continueButton = $("#ticket-continue");
    if (continueButton) {
      continueButton.addEventListener("click", function () {
        closeTicket();
        goTab("adas");
      });
    }

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeydown);

    window.addEventListener("hashchange", function () {
      var raw = "";
      try {
        raw = decodeURIComponent((location.hash || "").replace(/^#/, ""));
      } catch (error) {
        raw = (location.hash || "").replace(/^#/, "");
      }
      if (raw === "referencias") {
        applyTab("conclusion");
        window.requestAnimationFrame(scrollToRefs);
        return;
      }
      var tab = TAB_IDS.indexOf(raw) !== -1 ? raw : "inicio";
      if (tab !== state.tab) applyTab(tab);
    });
  }

  /* ------------------------- Arranque ------------------------- */

  function init() {
    loadStored();
    renderPortada();
    renderExplore();
    renderBest();
    renderUnitFilter();
    renderAdas();
    renderResumen();
    renderConclusion();
    renderCart();
    updateCounts();
    updateHero(0);
    bindEvents();
    route();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
