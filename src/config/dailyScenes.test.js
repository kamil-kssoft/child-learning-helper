import { dailyScenes, weekScenes, isCorrect } from './dailyScenes';
import { markItemComplete, loadProgress } from '../utils/learningProgress';

test('scenes have illustrated choices and complete translations', () => {
  expect(new Set(dailyScenes.map(s => s.area))).toEqual(new Set(['day', 'season', 'hygiene', 'clothes', 'safety', 'emotions']));
  expect(weekScenes.length).toBeGreaterThan(0);
  [...dailyScenes, ...weekScenes].forEach(scene => {
    expect(scene.picture).toBeTruthy();
    expect(scene.options.some(o => o.correct)).toBe(true);
    expect(scene.options.some(o => !o.correct)).toBe(true);
    ['pl', 'en', 'it'].forEach(lang => {
      expect(scene.question[lang]).toBeTruthy();
      scene.options.forEach(o => {
        expect(o.picture).toBeTruthy();
        expect(o.label[lang]).toBeTruthy();
      });
    });
  });
  expect(dailyScenes.find(s => s.area === 'emotions').options.filter(o => o.correct).length).toBeGreaterThan(1);
});

test('only correct choices can be recorded and progress survives reload', () => {
  localStorage.clear();
  const scene = dailyScenes[0];
  expect(isCorrect(scene, scene.options.findIndex(o => !o.correct))).toBe(false);
  expect(isCorrect(scene, scene.options.findIndex(o => o.correct))).toBe(true);
  markItemComplete('daily-scenes', scene.id);
  markItemComplete('daily-scenes', scene.id);
  expect(loadProgress()['daily-scenes']).toEqual([scene.id]);
});
