'use strict';
const DRAFT_KEY='principle.web.stargazing-draft.v1';
function checkedDraft(data) {
  if(data===null || typeof data!=='object' || Array.isArray(data)) throw new Error('草稿不是物件');
  if(data.version!==1) throw new Error('草稿版本不支援');
  if(typeof data.note!=='string' || data.note.length>280) throw new Error('文字格式或長度不合格');
  if(typeof data.packed!=='boolean') throw new Error('勾選狀態格式不合格');
  return {version:1,note:data.note,packed:data.packed};
}
function decodeDraft(raw) {
  if(raw===null) return null;
  return checkedDraft(JSON.parse(raw));
}
function encodeDraft(note,packed) {
  return JSON.stringify(checkedDraft({version:1,note:note,packed:packed}));
}
