/* ============================================================================
 * !Nocturne Batavia! — Lightweight Native glTF 2.0 (.glb) Loader for Three.js r128
 * Supports vertex-colored AND embedded-texture PBR .glb models (cards, monsters,
 * bosses, mounts, NPCs) with shared-GPU caching & instant cloning.
 * Zero external dependencies, offline WebViewAssetLoader & OTA compatible.
 * ============================================================================ */
(function () {
  if (window.NBGlbLoader) return;

  const TEMPLATE_CACHE = {};
  const PENDING_PROMISES = {};

  function readAccessor(gltf, binBuffer, accIdx) {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const numComp = acc.type === 'SCALAR' ? 1 : acc.type === 'VEC2' ? 2 : acc.type === 'VEC3' ? 3 : acc.type === 'VEC4' ? 4 : 1;
    const count = acc.count * numComp;
    let arr;
    switch (acc.componentType) {
      case 5126: arr = new Float32Array(binBuffer, byteOffset, count); break;
      case 5123: arr = new Uint16Array(binBuffer, byteOffset, count); break;
      case 5125: arr = new Uint32Array(binBuffer, byteOffset, count); break;
      case 5121: arr = new Uint8Array(binBuffer, byteOffset, count); break;
      default: arr = new Float32Array(binBuffer, byteOffset, count); break;
    }
    return { array: arr, itemSize: numComp };
  }

  function decodeEmbeddedImages(gltf, binBuffer) {
    const urls = [];
    const textures = [];
    const imgs = gltf.images || [];
    for (let i = 0; i < imgs.length; i++) {
      const imgDef = imgs[i];
      if (!imgDef || imgDef.bufferView === undefined) {
        urls.push(null);
        textures.push(null);
        continue;
      }
      try {
        const bv = gltf.bufferViews[imgDef.bufferView];
        const byteOffset = bv.byteOffset || 0;
        const byteLength = bv.byteLength || 0;
        const slice = new Uint8Array(binBuffer, byteOffset, byteLength);
        const blob = new Blob([slice], { type: imgDef.mimeType || 'image/jpeg' });
        const blobUrl = URL.createObjectURL(blob);
        urls.push(blobUrl);

        const tex = new THREE.Texture();
        tex.flipY = false; // glTF 2.0 UV origin is top-left
        if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
        const domImg = new Image();
        domImg.onload = function () {
          tex.image = domImg;
          tex.needsUpdate = true;
        };
        domImg.src = blobUrl;
        textures.push(tex);
      } catch (e) {
        urls.push(null);
        textures.push(null);
      }
    }
    return { urls, textures };
  }

  function resolveGlbTexture(gltf, imgTextures, texInfo) {
    if (!texInfo || texInfo.index === undefined) return null;
    const tDef = gltf.textures && gltf.textures[texInfo.index];
    if (!tDef || tDef.source === undefined) return null;
    return imgTextures[tDef.source] || null;
  }

  function parseGlb(arrayBuffer) {
    if (typeof THREE === 'undefined') {
      throw new Error('THREE is not loaded');
    }
    const dv = new DataView(arrayBuffer);
    const magic = dv.getUint32(0, true);
    const version = dv.getUint32(4, true);
    if (magic !== 0x46546C67 || version !== 2) {
      throw new Error('Invalid GLB header');
    }

    let offset = 12;
    let gltf = null;
    let binBuffer = null;

    while (offset < arrayBuffer.byteLength) {
      const chunkLen = dv.getUint32(offset, true);
      const chunkType = dv.getUint32(offset + 4, true);
      offset += 8;
      if (chunkType === 0x4E4F534A) {
        const jsonBytes = new Uint8Array(arrayBuffer, offset, chunkLen);
        const jsonStr = new TextDecoder('utf-8').decode(jsonBytes);
        gltf = JSON.parse(jsonStr);
      } else if (chunkType === 0x004E4942) {
        binBuffer = arrayBuffer.slice(offset, offset + chunkLen);
      }
      offset += chunkLen;
    }

    if (!gltf || !binBuffer) {
      throw new Error('Incomplete GLB chunks');
    }

    // Detect per-material COLOR_0 usage so existing vertex-colored models keep vertexColors=true
    // while textured/PBR models (like Tarot cards) render textures & baseColorFactor cleanly.
    const matUsesVertexColor = {};
    (gltf.meshes || []).forEach((mDef) => {
      (mDef.primitives || []).forEach((prim) => {
        if (prim.material !== undefined && prim.attributes && prim.attributes.COLOR_0 !== undefined) {
          matUsesVertexColor[prim.material] = true;
        }
      });
    });

    const embedded = decodeEmbeddedImages(gltf, binBuffer);

    const materials = (gltf.materials || []).map((m, idx) => {
      const pbr = m.pbrMetallicRoughness || {};
      const baseTex = resolveGlbTexture(gltf, embedded.textures, pbr.baseColorTexture);
      const emTex = resolveGlbTexture(gltf, embedded.textures, m.emissiveTexture);
      const hasVColor = !!matUsesVertexColor[idx];
      const side = m.doubleSided ? THREE.DoubleSide : THREE.FrontSide;
      const isEmissiveOnly = !baseTex && !emTex && Array.isArray(m.emissiveFactor) &&
        (m.emissiveFactor[0] > 0.1 || m.emissiveFactor[1] > 0.1 || m.emissiveFactor[2] > 0.1);

      let mat;
      if (isEmissiveOnly) {
        mat = new THREE.MeshBasicMaterial({
          vertexColors: hasVColor,
          side: side
        });
      } else {
        const opts = {
          vertexColors: hasVColor,
          specular: pbr.metallicFactor >= 0.7 ? 0xffe4a0 : 0x525a70,
          shininess: pbr.metallicFactor >= 0.7 ? 68 : 42,
          side: side
        };
        if (baseTex) {
          opts.map = baseTex;
        } else if (!hasVColor && Array.isArray(pbr.baseColorFactor) && pbr.baseColorFactor.length >= 3) {
          opts.color = new THREE.Color(pbr.baseColorFactor[0], pbr.baseColorFactor[1], pbr.baseColorFactor[2]);
        }
        if (emTex) {
          opts.emissiveMap = emTex;
          const ef = Array.isArray(m.emissiveFactor) ? m.emissiveFactor : [0.22, 0.22, 0.22];
          opts.emissive = new THREE.Color(
            Math.max(0.28, ef[0] || 0),
            Math.max(0.28, ef[1] || 0),
            Math.max(0.28, ef[2] || 0)
          );
        }
        mat = new THREE.MeshPhongMaterial(opts);
      }
      mat.userData = { shared: true };
      return mat;
    });

    const fallbackMat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      specular: 0x202430,
      shininess: 20,
      side: THREE.DoubleSide
    });
    fallbackMat.userData = { shared: true };

    const meshBuilders = (gltf.meshes || []).map((mDef) => {
      return (mDef.primitives || []).map((prim) => {
        const geo = new THREE.BufferGeometry();
        if (prim.attributes.POSITION !== undefined) {
          const p = readAccessor(gltf, binBuffer, prim.attributes.POSITION);
          geo.setAttribute('position', new THREE.BufferAttribute(p.array, p.itemSize));
        }
        if (prim.attributes.NORMAL !== undefined) {
          const n = readAccessor(gltf, binBuffer, prim.attributes.NORMAL);
          geo.setAttribute('normal', new THREE.BufferAttribute(n.array, n.itemSize));
        }
        if (prim.attributes.TEXCOORD_0 !== undefined) {
          const uv = readAccessor(gltf, binBuffer, prim.attributes.TEXCOORD_0);
          geo.setAttribute('uv', new THREE.BufferAttribute(uv.array, uv.itemSize));
        }
        if (prim.attributes.COLOR_0 !== undefined) {
          const c = readAccessor(gltf, binBuffer, prim.attributes.COLOR_0);
          geo.setAttribute('color', new THREE.BufferAttribute(c.array, c.itemSize));
        }
        if (prim.indices !== undefined) {
          const idx = readAccessor(gltf, binBuffer, prim.indices);
          geo.setIndex(new THREE.BufferAttribute(idx.array, 1));
        }
        if (!geo.attributes.normal) {
          geo.computeVertexNormals();
        }
        geo.userData = { shared: true };
        const mat = (prim.material !== undefined && materials[prim.material]) ? materials[prim.material] : fallbackMat;
        return { geo, mat };
      });
    });

    return { gltf, meshBuilders, imageUrls: embedded.urls };
  }

  function instantiateTemplate(tpl) {
    const gltf = tpl.gltf;
    const meshBuilders = tpl.meshBuilders;
    const nodeMap = {};

    const threeNodes = (gltf.nodes || []).map((nDef, i) => {
      const grp = new THREE.Group();
      grp.name = nDef.name || ('Node_' + i);
      if (Array.isArray(nDef.translation)) {
        grp.position.set(nDef.translation[0], nDef.translation[1], nDef.translation[2]);
      }
      if (Array.isArray(nDef.rotation)) {
        grp.quaternion.set(nDef.rotation[0], nDef.rotation[1], nDef.rotation[2], nDef.rotation[3]);
      }
      if (Array.isArray(nDef.scale)) {
        grp.scale.set(nDef.scale[0], nDef.scale[1], nDef.scale[2]);
      }
      if (nDef.mesh !== undefined && meshBuilders[nDef.mesh]) {
        const prims = meshBuilders[nDef.mesh];
        for (let p = 0; p < prims.length; p++) {
          const mesh = new THREE.Mesh(prims[p].geo, prims[p].mat);
          mesh.frustumCulled = false;
          grp.add(mesh);
        }
      }
      nodeMap[grp.name] = grp;
      return grp;
    });

    (gltf.nodes || []).forEach((nDef, i) => {
      if (Array.isArray(nDef.children)) {
        for (let c = 0; c < nDef.children.length; c++) {
          const child = threeNodes[nDef.children[c]];
          if (child) threeNodes[i].add(child);
        }
      }
    });

    const root = new THREE.Group();
    const sceneDef = (gltf.scenes && gltf.scenes[gltf.scene || 0]) || { nodes: [0] };
    (sceneDef.nodes || []).forEach((ni) => {
      if (threeNodes[ni]) root.add(threeNodes[ni]);
    });

    return { scene: root, nodes: nodeMap };
  }

  function fetchTemplate(url) {
    if (TEMPLATE_CACHE[url]) return Promise.resolve(TEMPLATE_CACHE[url]);
    if (PENDING_PROMISES[url]) return PENDING_PROMISES[url];
    PENDING_PROMISES[url] = fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' loading ' + url);
        return res.arrayBuffer();
      })
      .then(function (buf) {
        const tpl = parseGlb(buf);
        TEMPLATE_CACHE[url] = tpl;
        delete PENDING_PROMISES[url];
        return tpl;
      })
      .catch(function (err) {
        delete PENDING_PROMISES[url];
        throw err;
      });
    return PENDING_PROMISES[url];
  }

  window.NBGlbLoader = {
    preload: function (url) {
      return fetchTemplate(url).then(function () { return true; });
    },
    isReady: function (url) {
      return !!TEMPLATE_CACHE[url];
    },
    getImageUrls: function (url) {
      return (TEMPLATE_CACHE[url] && TEMPLATE_CACHE[url].imageUrls) ? TEMPLATE_CACHE[url].imageUrls : [];
    },
    cloneSync: function (url) {
      if (!TEMPLATE_CACHE[url]) return null;
      return instantiateTemplate(TEMPLATE_CACHE[url]);
    },
    load: function (url) {
      return fetchTemplate(url).then(function (tpl) {
        return instantiateTemplate(tpl);
      });
    },
    purgeEnvTemplates: function () {
      const keys = Object.keys(TEMPLATE_CACHE);
      let cleared = 0;
      for (let i = 0; i < keys.length; i++) {
        if (keys[i].indexOf('prop_') !== -1 || keys[i].indexOf('arch_') !== -1) {
          delete TEMPLATE_CACHE[keys[i]];
          cleared++;
        }
      }
      return cleared;
    }
  };
})();
