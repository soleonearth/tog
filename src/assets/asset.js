/**
 * @callback onProgressCallback
 * @param {number} loaded
 * @param {number} total
 * @returns {void}
 */

/** @template T */
class Asset {
  constructor() {}

  /**
   * @param {onProgressCallback} onProgress
   * @returns {Promise<T>}
   */
  async load(onProgress = () => {}) {
    throw new Error("Asset.load() must be implemented by subclass");
  }
}

/**
 * @param {string} url
 * @param {onProgressCallback} onProgress
 * @returns {Promise<Blob>}
 */
function download(url, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("GET", url);
    xhr.responseType = "blob";

    xhr.onprogress = (e) => {
      onProgress(e.loaded, e.total);
    };

    xhr.onload = (e) => {
      if ((xhr.status >= 200) & (xhr.status < 300)) {
        resolve(xhr.response);
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error("Download failed"));
    xhr.onabort = () => reject(new Error("Download aborted"));

    xhr.send();
  });
}

export default Asset;
export { download };
