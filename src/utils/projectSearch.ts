export interface SearchableProjectFields {
  title: string;
  shortDescription: string;
  detailedDescription?: string;
  problemStatement?: string;
  proposedSolution?: string;
  mainFeatures?: string;
  realWorldUseCases?: string;
  targetAudience?: string;
  categoryName: string;
  publisherName: string;
  collegeName: string;
  department?: string;
  technologies: string[];
  programmingLanguages?: string;
  frameworks?: string;
  libraries?: string;
  tools?: string;
  hardwareComponents?: string;
}

/**
 * Matches a project against a free-text search query covering:
 * - project name (title)
 * - technologies (tags, languages, frameworks, libraries, tools, hardware)
 * - project theme / domain (category, descriptions, problem, solution, use cases, audience)
 * - creator & institution (publisherName, collegeName, department)
 */
export function matchesProjectSearch(
  project: SearchableProjectFields,
  rawQuery: string
): boolean {
  const normalized = rawQuery.trim().toLowerCase();
  if (!normalized) return true;

  const terms = normalized.split(/\s+/).filter(Boolean);
  if (!terms.length) return true;

  const haystack = [
    project.title,
    project.shortDescription,
    project.detailedDescription || '',
    project.problemStatement || '',
    project.proposedSolution || '',
    project.mainFeatures || '',
    project.realWorldUseCases || '',
    project.targetAudience || '',
    project.categoryName,
    project.publisherName,
    project.collegeName,
    project.department || '',
    project.programmingLanguages || '',
    project.frameworks || '',
    project.libraries || '',
    project.tools || '',
    project.hardwareComponents || '',
    ...project.technologies,
  ]
    .join(' ')
    .toLowerCase();

  return terms.every((term) => haystack.includes(term));
}
