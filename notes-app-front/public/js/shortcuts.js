(function () {
  document.addEventListener("keydown", function (e) {
    const isSave = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s";
    if (!isSave) return;

    const target = e.target;
    if (!target) return;

    const form = target.closest && target.closest("form");
    if (form) {
      e.preventDefault();
      form.submit();
    }
  });
})();
