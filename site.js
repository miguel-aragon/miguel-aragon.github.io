// Three small jobs: switch pages, filter publications, show images large.

// ---------- pages ----------
const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".top nav a");
const lightbox = document.getElementById("lightbox");

function showPage(isNavigation) {
  const hash = window.location.hash.slice(1);

  // "#main" is the skip link: keep the page that is already on screen
  if (hash === "main" && document.querySelector(".page.active")) {
    return;
  }

  // "gallery-spine" means: page "gallery", then scroll to that theme
  let pageName = hash.split("-")[0];
  const isPage = Array.from(pages).some(function (page) {
    return page.id === pageName;
  });
  if (!isPage) {
    pageName = "home";
  }

  pages.forEach(function (page) {
    page.classList.toggle("active", page.id === pageName);
  });

  navLinks.forEach(function (link) {
    if (link.dataset.page === pageName) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  const target = document.getElementById(hash);
  if (target && hash !== pageName) {
    target.scrollIntoView({ behavior: "instant" });
  } else if (isNavigation) {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

window.addEventListener("hashchange", function () {
  if (lightbox.open) {
    lightbox.close(); // the browser's Back button closes the viewer
  }
  showPage(true);
});
showPage(false);

// the skip link moves the focus and leaves the address alone
document.querySelector(".skip").addEventListener("click", function (event) {
  event.preventDefault();
  document.getElementById("main").focus();
});

// ---------- publication filter ----------
const searchBox = document.getElementById("paper-search");
const paperCount = document.getElementById("paper-count");

// lower case without accents, so "aragon" finds "Aragón"
function simplify(text) {
  const separated = text.normalize("NFD");
  const withoutAccents = separated.replace(/\p{Diacritic}/gu, "");
  return withoutAccents.toLowerCase();
}

function filterPapers() {
  const words = simplify(searchBox.value.trim()).split(/\s+/);
  let shown = 0;

  document.querySelectorAll("#research .year-group").forEach(function (group) {
    const year = group.querySelector("h2").textContent;
    let shownInYear = 0;

    group.querySelectorAll(".paper").forEach(function (paper) {
      const text = simplify(paper.textContent + " " + year);
      const textMatches = words.every(function (word) {
        return text.includes(word);
      });
      paper.hidden = !textMatches;
      if (!paper.hidden) {
        shownInYear += 1;
      }
    });

    group.hidden = shownInYear === 0;
    shown += shownInYear;
  });

  if (shown === 0) {
    paperCount.textContent = "No publications match. Try a shorter search.";
  } else {
    paperCount.textContent = "Showing " + shown;
  }
}

searchBox.addEventListener("input", filterPapers);
filterPapers();

// ---------- image viewer ----------
const stage = document.querySelector(".lightbox-stage");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxCaption = document.getElementById("lightbox-caption");
const sizeButton = document.getElementById("lightbox-size");
const prevButton = document.getElementById("lightbox-prev");
const nextButton = document.getElementById("lightbox-next");
let group = []; // thumbnails of the current theme
let position = 0;

function setFullSize(isFull) {
  stage.classList.toggle("full", isFull);
  sizeButton.textContent = isFull ? "Fit to screen" : "Full size";
}

function showImage(index) {
  position = (index + group.length) % group.length;
  const link = group[position];
  setFullSize(false);
  sizeButton.hidden = true; // until we know the image is bigger than the screen
  lightboxImage.src = link.href;
  lightboxImage.alt = link.dataset.caption;
  lightboxCaption.textContent = link.dataset.caption;
}

lightboxImage.addEventListener("load", function () {
  const widerThanScreen = lightboxImage.naturalWidth > stage.clientWidth;
  const tallerThanScreen = lightboxImage.naturalHeight > stage.clientHeight;
  sizeButton.hidden = !(widerThanScreen || tallerThanScreen);
});

document.querySelectorAll("a.zoom").forEach(function (link) {
  link.addEventListener("click", function (event) {
    if (!lightbox.showModal) {
      return; // old browser: just open the image
    }
    event.preventDefault();
    group = Array.from(document.querySelectorAll('a.zoom[data-group="' + link.dataset.group + '"]'));
    prevButton.hidden = group.length < 2;
    nextButton.hidden = group.length < 2;
    lightbox.showModal();
    showImage(group.indexOf(link));
  });
});

sizeButton.addEventListener("click", function () {
  setFullSize(!stage.classList.contains("full"));
});
prevButton.addEventListener("click", function () {
  showImage(position - 1);
});
nextButton.addEventListener("click", function () {
  showImage(position + 1);
});
document.getElementById("lightbox-close").addEventListener("click", function () {
  lightbox.close();
});
lightbox.addEventListener("keydown", function (event) {
  if (event.key === "ArrowLeft") {
    showImage(position - 1);
  }
  if (event.key === "ArrowRight") {
    showImage(position + 1);
  }
});

// swipe left or right on a touch screen
let touchStartX = 0;
stage.addEventListener("touchstart", function (event) {
  touchStartX = event.changedTouches[0].clientX;
});
stage.addEventListener("touchend", function (event) {
  if (stage.classList.contains("full") || group.length < 2) {
    return; // at full size a swipe scrolls the image
  }
  const distance = event.changedTouches[0].clientX - touchStartX;
  if (distance > 50) {
    showImage(position - 1);
  } else if (distance < -50) {
    showImage(position + 1);
  }
});
