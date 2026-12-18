export type AssetProgress = (loaded: number, total: number) => void;
export type AssetManifest = Readonly<Record<string, Asset<unknown>>>;
export type LoadedAssets<Manifest extends AssetManifest> = {
  readonly [Key in keyof Manifest]: Manifest[Key] extends Asset<infer Value>
    ? Value
    : never;
};

abstract class Asset<Value> {
  abstract load(onProgress?: AssetProgress): Promise<Value>;
}

function download(
  url: string,
  onProgress: AssetProgress = () => {},
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open("GET", url);
    xhr.responseType = "blob";
    xhr.timeout = 30_000;

    xhr.onprogress = (e) => {
      onProgress(e.loaded, e.total);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const response: unknown = xhr.response;
        if (response instanceof Blob) resolve(response);
        else reject(new Error("Download did not return a blob"));
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error("Download failed"));
    xhr.onabort = () => reject(new Error("Download aborted"));
    xhr.ontimeout = () => reject(new Error("Download timed out"));

    xhr.send();
  });
}

export default Asset;
export { download };
