(() => {
  'use strict';
  const ranges = new Map([
    ['1-4', [[23, 43], [47, 58], [65, 88], [93, 127]]],
    ['5', [[133, 161]]],
    ['6', [[165, 189]]],
    ['7', [[195, 241]]],
    ['8-9', [[249, 262], [267, 295]]],
    ['10', [[303, 353]]],
  ]);
  window.IEChapters = {
    has: key => ranges.has(key),
    bankId(key, fallback) {
      if (!ranges.has(key)) return fallback;
      return key.includes('-') ? key : Number(key);
    },
    first: key => ranges.get(String(key))[0][0],
    pages(key) {
      return ranges.get(String(key)).flatMap(([start, end]) =>
        Array.from({length: end - start + 1}, (_, index) => start + index));
    },
  };
})();
