import { BeeTilemapLoader } from 'beeengine';
import { LEVELS } from './levels.js';

function tilesetImages(mapJson) {
  const tilesets = Array.isArray(mapJson.tilesets) ? mapJson.tilesets : [];
  const paths = tilesets.flatMap((tileset) => [tileset.image, ...(tileset.tiles || []).map((tile) => tile.image)]);
  return paths.filter(Boolean).map((path) => path.split(/[\\/]/).pop());
}

/**
 * Loads each level the first time it is asked for, and keeps it.
 * `loadSound(name)` ends when the track is ready or is not worth waiting for. It never rejects.
 * `track(promise)` is told about each file, and gives the same promise back.
 * `addScene(level, index)` receives the LEVELS entry plus its files. The level is ready when it ends.
 */
export function createLevelLoader(game, loadSound, track, addScene) {
  const statuses = LEVELS.map(() => 'idle');
  const loads = [];
  const files = new Map();

  // Levels share some files, such as the tilesets and the music. Each one is downloaded once.
  function once(name, load) {
    if (!files.has(name)) {
      const pending = load();
      files.set(name, pending);
      // A failed file can be asked for again.
      pending.catch(() => files.delete(name));
    }
    return files.get(name);
  }

  function loadImage(name) {
    return once(name, () => track(game.assets.loadImage(name, new URL(`../assets/${name}`, import.meta.url).href)));
  }

  async function loadMap(file) {
    const response = await fetch(new URL(`../maps/${file}`, import.meta.url).href);
    if (!response.ok) throw new Error(`The level map ${file} could not be loaded.`);
    const mapJson = await response.json();
    // BeeTilemapLoader finds these images by name. Its own preload would hide a missing one.
    await Promise.all(tilesetImages(mapJson).map(loadImage));
    const tilemap = new BeeTilemapLoader(game);
    tilemap.load(mapJson);
    if (!tilemap.isLoaded) throw new Error(`The level map ${file} could not be read.`);
    return { tilemap, mapJson };
  }

  async function run(index) {
    const level = LEVELS[index];
    try {
      const [map, backgroundImage, enemiesImage] = await Promise.all([
        track(loadMap(level.map)),
        loadImage(level.background),
        loadImage(level.enemies),
        once(level.music, () => loadSound(level.music))
      ]);
      let bossImages = null;
      if (level.boss) {
        const [sheet, projectiles] = await Promise.all([loadImage(level.boss.sheet), loadImage(level.boss.projectiles)]);
        bossImages = { sheet, projectiles };
      }
      await addScene({ ...level, ...map, backgroundImage, enemiesImage, bossImages }, index);
      statuses[index] = 'ready';
    } catch (error) {
      console.warn(`Level ${index + 1} could not be loaded.`, error);
      statuses[index] = 'failed';
    }
  }

  return {
    /** 'idle', 'loading', 'ready', or 'failed'. */
    status: (index) => statuses[index],

    /** Never rejects: read the result with status(). A failed level is tried again. */
    load(index) {
      if (statuses[index] === 'idle' || statuses[index] === 'failed') {
        statuses[index] = 'loading';
        loads[index] = run(index);
      }
      return loads[index];
    }
  };
}
