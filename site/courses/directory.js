// Shared by the course picker and the static catalogue generator.
(function () {
  function escape(value) {
    return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  }

  function directoryList(kind, rows, id, stage) {
    const label = {units:'單元目錄', articles:'文章目錄', extensions:'延伸閱讀'}[kind];
    let coreNumber = stage ? stage.start - 1 : 0;
    const items = rows.map(row => {
      const number = row.optional ? '選修' : String(++coreNumber).padStart(2, '0');
      const note = row.note ? '<span class="directory-note">'+escape(row.note)+'</span>' : '';
      const count = row.count === undefined ? '' : '<span class="directory-count">'+row.count+' 篇'+
        (row.extensionCount ? '＋'+row.extensionCount+' 篇選讀' : '')+'</span>';
      const estimate = row.estimate ? '<span class="directory-estimate">正文 '+escape(row.estimate)+'</span>' : '';
      const meta = count || estimate ? '<span class="directory-meta">'+count+estimate+'</span>' : '';
      const target = row.id ? ' id="'+escape(row.id)+'"' : '';
      return '<li'+target+'><a class="directory-row" href="'+escape(row.href)+'"><span class="directory-number">'+escape(row.label || number)+'</span><span class="directory-copy"><strong>'+escape(row.title)+'</strong>'+note+'</span>'+meta+'</a></li>';
    });
    const naming = stage
      ? ' data-stage-start="'+stage.start+'" start="'+stage.start+'" aria-labelledby="'+escape(stage.labelledBy)+'"'
      : ' aria-label="'+label+'"';
    return '<ol'+(id ? ' id="'+escape(id)+'"' : '')+' data-directory="'+kind+'"'+naming+'>\n'+items.join('\n')+'\n</ol>';
  }

  function readingEstimate(minutes) {
    if (!minutes) return '';
    if (minutes <= 5) return '約 5 分鐘內';
    const step = minutes >= 60 ? 10 : 5;
    const low = Math.max(5, Math.floor(minutes * .8 / step) * step);
    const high = Math.ceil(minutes * 1.2 / step) * step;
    return '約 '+low+'–'+high+' 分鐘';
  }

  function unitCounts(unit) {
    return {count:unit.articles.length, extensionCount:unit.extensions?.length || 0};
  }

  function unitCountLabel(unit) {
    const {count, extensionCount} = unitCounts(unit);
    return (unit.optional ? '選修 · ' : '') + count + ' 篇文章' +
      (extensionCount ? '＋' + extensionCount + ' 篇選讀' : '');
  }

  function courseCounts(course) {
    let core = 0, optional = 0, extensions = 0;
    for (const unit of course.units) {
      const {count, extensionCount} = unitCounts(unit);
      if (unit.optional) optional += count;
      else core += count;
      extensions += extensionCount;
    }
    return {units:course.units.length, articles:core + optional + extensions, core, optional, extensions};
  }

  function courseArticleCountLabel({articles, core, optional, extensions}) {
    if (!optional && !extensions) return articles + ' 篇課文';
    const parts = [];
    if (core) parts.push(core + ' 篇正課');
    if (optional) parts.push(optional + ' 篇選修');
    if (extensions) parts.push(extensions + ' 篇選讀');
    return parts.join('＋');
  }

  function courseCountLabel(counts) {
    return counts.units + ' 個單元 · ' + courseArticleCountLabel(counts);
  }

  function unitRows(course, outcomes, readingTimes = {}) {
    return course.units.map(unit => {
      const estimate = unit.articles.every(([href]) => readingTimes[href])
        ? readingEstimate(unit.articles.reduce((sum,[href]) => sum + readingTimes[href],0)) + (unit.readingEstimateNote || '')
        : '';
      return {href:unit.href, title:unit.title, note:outcomes[unit.title], optional:unit.optional, ...unitCounts(unit), estimate};
    });
  }

  const api = {directoryList, unitRows, unitCountLabel, courseCounts, courseArticleCountLabel, courseCountLabel, readingEstimate, escape};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.CourseDirectory = api;
})();
