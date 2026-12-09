'use strict';
function removeById(items, id) {
  const index = items.findIndex(function (item) { return item.id === id; });
  if (index === -1) { return null; }
  const removed = items.splice(index, 1);
  return { item: removed[0], index: index };
}
