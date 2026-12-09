(() => {
  const group = document.currentScript.dataset.group;
  const options = group === "a4" ? ["coupling","sizing"] : ["pseudo","sharing","domino"];
  const requested = location.hash.slice(1);
  const value = options.includes(requested) ? requested : options[0];
  location.replace(new URL("./?experiment=" + value, document.currentScript.src));
})();
