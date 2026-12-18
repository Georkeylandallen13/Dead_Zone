/* DEAD ZONE v519 — conservative environment material finish pass
 * Intended to be loaded after the core game script has defined mat().
 * No new geometry, textures, lights, or per-frame work.
 */
(function () {
  'use strict';
  if (window.__DZ_V519_SURFACE_FINISH__) return;
  if (typeof window.mat !== 'function') {
    console.warn('[DZ v519] mat() was not available; patch not applied.');
    return;
  }

  var originalMat = window.mat;
  var changed = 0;
  window.mat = function (key, options) {
    var material = originalMat.apply(this, arguments);
    try {
      if (!material || !material.userData || material.userData.dzV519) return material;
      var name = String(key || '').toLowerCase();

      // Leave transparent, emissive, organic and liquid materials untouched.
      if (/glass|window|ice|water|skin|zomb|blood|glow|neon|emiss|fire|smoke/.test(name)) return material;

      if (/asphalt|road|pave|street|ground|concrete|cement|brick|wall|plaster|stone|rock|rubble|curb/.test(name)) {
        material.roughness = Math.max(Number(material.roughness) || 0, 0.88);
        if (!material.metalnessMap) material.metalness = Math.min(Number(material.metalness) || 0, 0.04);
      } else if (/wood|plank|crate|door|timber|fence/.test(name)) {
        material.roughness = Math.max(Number(material.roughness) || 0, 0.82);
        if (!material.metalnessMap) material.metalness = Math.min(Number(material.metalness) || 0, 0.08);
      } else if (/metal|steel|iron|pipe|barrel|vehicle|car|weapon|gun/.test(name)) {
        material.roughness = Math.max(Number(material.roughness) || 0, 0.48);
        if (!material.metalnessMap) material.metalness = Math.max(Number(material.metalness) || 0, 0.32);
      } else {
        return material;
      }

      material.userData.dzV519 = true;
      material.needsUpdate = true;
      changed++;
    } catch (error) {
      console.warn('[DZ v519] material skipped:', key, error);
    }
    return material;
  };

  window.DZV519 = { enabled: true, changedMaterials: function () { return changed; } };
  console.info('[DZ v519] environment material finish pass installed');
})();
