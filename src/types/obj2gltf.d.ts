declare module "obj2gltf" {
  interface Obj2GltfOptions {
    binary?: boolean;
    separate?: boolean;
    separateTextures?: boolean;
    metallicRoughness?: boolean;
    secure?: boolean;
    [key: string]: unknown;
  }

  function obj2gltf(
    objPath: string,
    options?: Obj2GltfOptions
  ): Promise<object | ArrayBuffer>;

  export = obj2gltf;
}
