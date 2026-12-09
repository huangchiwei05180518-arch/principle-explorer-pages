export async function prepareClip(video) {
  const source = video.querySelector('source').src;
  try {
    // A local object URL enables seeking on hosts that serve only whole files.
    const response = await fetch(source);
    if (!response.ok) throw new Error(`Video request failed: ${response.status}`);
    video.src = URL.createObjectURL(await response.blob());
  } catch {
    video.src = source;
  }
  video.preload = 'metadata';
  video.controls = true;
}
