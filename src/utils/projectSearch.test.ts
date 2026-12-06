import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesProjectSearch, SearchableProjectFields } from './projectSearch';

const sampleProject: SearchableProjectFields = {
  title: 'KrishiPulse LoRaWAN Soil & Microclimate Mesh',
  shortDescription: 'Solar-powered sensor nodes measuring root-zone moisture across campus plots.',
  detailedDescription: 'Replaces cellular telemetry with ultra-low-power STM32 nodes.',
  problemStatement: 'Smallholder farms lose irrigation water without multi-depth telemetry.',
  proposedSolution: 'Weatherproof drip valve actuation pipeline.',
  mainFeatures: '6 km LoRa range; anomaly alerts',
  realWorldUseCases: 'Agricultural research beds, greenhouse automation',
  targetAudience: 'Agronomy departments and cooperative farms',
  categoryName: 'Internet of Things (IoT)',
  publisherName: 'Aarav Sharma',
  collegeName: 'IIT Bombay',
  department: 'Electrical Engineering',
  technologies: ['Python', 'LoRaWAN', 'STM32', 'React'],
  programmingLanguages: 'C++, Python, TypeScript',
  frameworks: 'FastAPI, React',
  libraries: 'RadioLib',
  tools: 'KiCad 8, Docker',
  hardwareComponents: 'STM32WL55, SX1276, Solar Panel',
};

test('matchesProjectSearch matches project title', () => {
  assert.equal(matchesProjectSearch(sampleProject, 'KrishiPulse'), true);
});

test('matchesProjectSearch matches technologies and hardware tools', () => {
  assert.equal(matchesProjectSearch(sampleProject, 'LoRaWAN'), true);
  assert.equal(matchesProjectSearch(sampleProject, 'KiCad'), true);
  assert.equal(matchesProjectSearch(sampleProject, 'FastAPI'), true);
});

test('matchesProjectSearch matches project theme and domain fields', () => {
  assert.equal(matchesProjectSearch(sampleProject, 'agriculture'), false);
  assert.equal(matchesProjectSearch(sampleProject, 'agricultural'), true);
  assert.equal(matchesProjectSearch(sampleProject, 'greenhouse irrigation'), true);
  assert.equal(matchesProjectSearch(sampleProject, 'solar telemetry'), true);
});

test('matchesProjectSearch returns false when terms do not match', () => {
  assert.equal(matchesProjectSearch(sampleProject, 'blockchain'), false);
  assert.equal(matchesProjectSearch(sampleProject, 'solar blockchain'), false);
});
