'use strict';
function getActivity(shouldFail) {
  return new Promise(function (resolve, reject) {
    setTimeout(function () {
      if (shouldFail) {
        reject(new Error('模擬活動來源暫時不可用'));
        return;
      }
      resolve({ title: '週六觀星', seats: 12 });
    }, 1200);
  });
}
