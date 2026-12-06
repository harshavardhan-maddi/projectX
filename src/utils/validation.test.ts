import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidEmail,
  isValidHttpUrl,
  validatePasswordStrength,
  isValidMobileNumber,
  applyProfilePrivacy,
  compareProjectsByPopularity,
  slugify,
  validateSignupStep,
  validatePublishStep,
} from './validation';

test('email validation accepts valid emails and rejects malformed ones', () => {
  assert.equal(isValidEmail('student@iitb.ac.in'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail('a@b.c'), false);
});

test('URL validation enforces http/https and allows empty when optional', () => {
  assert.equal(isValidHttpUrl('https://github.com/student/project', true), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)', false), false);
  assert.equal(isValidHttpUrl('', false), true);
  assert.equal(isValidHttpUrl('', true), false);
});

test('password strength requires 8+ chars with letters and numbers', () => {
  assert.equal(validatePasswordStrength('Campus2026').valid, true);
  assert.equal(validatePasswordStrength('short1').valid, false);
  assert.equal(validatePasswordStrength('onlyletters').valid, false);
});

test('mobile validation accepts 10-15 digits with formatting', () => {
  assert.equal(isValidMobileNumber('+91 98765 43210'), true);
  assert.equal(isValidMobileNumber('12345'), false);
});

test('profile privacy hides private contact fields from public viewers', () => {
  const hidden = applyProfilePrivacy({
    email: 'ananya@college.edu',
    mobileNumber: '9876543210',
    rollNumber: '22CS104',
    showEmail: false,
    showMobile: false,
    showRollNumber: true,
    viewerIsOwnerOrAdmin: false,
  });
  assert.equal(hidden.email, null);
  assert.equal(hidden.mobileNumber, null);
  assert.equal(hidden.rollNumber, '22CS104');

  const ownerView = applyProfilePrivacy({
    email: 'ananya@college.edu',
    mobileNumber: '9876543210',
    rollNumber: '22CS104',
    showEmail: false,
    showMobile: false,
    showRollNumber: false,
    viewerIsOwnerOrAdmin: true,
  });
  assert.equal(ownerView.email, 'ananya@college.edu');
  assert.equal(ownerView.mobileNumber, '9876543210');
  assert.equal(ownerView.rollNumber, '22CS104');
});

test('popularity sorting ranks by likes descending then publication date descending', () => {
  const sorted = [
    { id: 1, likesCount: 5, publishedAt: '2026-10-01T10:00:00Z' },
    { id: 2, likesCount: 12, publishedAt: '2026-09-15T10:00:00Z' },
    { id: 3, likesCount: 5, publishedAt: '2026-11-01T10:00:00Z' },
  ].sort(compareProjectsByPopularity);

  assert.deepEqual(
    sorted.map((p) => p.id),
    [2, 3, 1]
  );
});

test('slugify formats category and tech names cleanly', () => {
  assert.equal(slugify('Internet of Things (IoT)'), 'internet-of-things-iot');
  assert.equal(slugify('Hardware + Software'), 'hardware-software');
});

test('signup wizard step validation checks each step cleanly', () => {
  const validSignup = {
    fullName: 'Ananya Verma',
    rollNumber: '22CS104',
    collegeName: 'NIT Surathkal',
    department: 'Computer Science',
    email: 'ananya@nitk.edu.in',
    mobileNumber: '+91 98765 43210',
    password: 'Campus2026',
    confirmPassword: 'Campus2026',
  };

  assert.equal(validateSignupStep(1, validSignup), null);
  assert.notEqual(validateSignupStep(1, { ...validSignup, collegeName: '' }), null);
  assert.equal(validateSignupStep(2, validSignup), null);
  assert.notEqual(validateSignupStep(2, { ...validSignup, email: 'bad-email' }), null);
  assert.notEqual(validateSignupStep(2, { ...validSignup, mobileNumber: '123' }), null);
  assert.equal(validateSignupStep(3, validSignup), null);
  assert.notEqual(validateSignupStep(3, { ...validSignup, confirmPassword: 'Other' }), null);
});

test('publish wizard step validation enforces required basic details, optional valid URLs, and team leader', () => {
  const validPublish = {
    title: 'LoRaWAN Soil Sensor Mesh',
    shortDescription: 'Low-power campus agriculture telemetry network built with ESP32.',
    categoryId: 1 as number | '',
    githubUrl: 'https://github.com/campus/lorawan',
    deployedUrl: '',
    documentationUrl: '',
    demoVideoUrl: '',
    projectType: 'individual' as const,
    teamLeaderName: '',
  };

  assert.equal(validatePublishStep(1, validPublish), null);
  assert.notEqual(validatePublishStep(1, { ...validPublish, title: 'Hi' }), null);
  assert.notEqual(validatePublishStep(1, { ...validPublish, shortDescription: 'Too short' }), null);
  assert.notEqual(validatePublishStep(1, { ...validPublish, categoryId: '' }), null);
  assert.equal(validatePublishStep(5, validPublish), null);
  assert.notEqual(validatePublishStep(5, { ...validPublish, githubUrl: 'ftp://bad' }), null);
  assert.equal(validatePublishStep(6, validPublish), null);
  assert.notEqual(
    validatePublishStep(6, { ...validPublish, projectType: 'team', teamLeaderName: '' }),
    null
  );
  assert.equal(
    validatePublishStep(6, { ...validPublish, projectType: 'team', teamLeaderName: 'Aarav Sharma' }),
    null
  );
});
