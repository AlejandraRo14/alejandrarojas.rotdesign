/* La estrella plateada (modelos/estrella.glb, exportada de estrella_plateada.blend)
   con los reflejos del mismo estudio de luz del archivo de Blender */
export async function loadStar({ THREE, GLTFLoader, renderer }) {
  const material = new THREE.MeshStandardMaterial({ metalness: 1, roughness: .16, flatShading: true, side: THREE.DoubleSide });
  const [gltf, sky] = await Promise.all([
    new GLTFLoader().loadAsync('modelos/estrella.glb'),
    new THREE.TextureLoader().loadAsync('modelos/estudio.webp')
  ]);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  sky.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer);
  material.envMap = pm.fromEquirectangular(sky).texture;
  sky.dispose(); pm.dispose();
  gltf.scene.traverse(o => { if (o.isMesh) o.material = material; });
  return { object: gltf.scene, material };
}
