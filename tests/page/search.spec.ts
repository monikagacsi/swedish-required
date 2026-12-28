import { ad, ADS, category, expect, jobs, open, summary, test } from './sample';

test.describe('searching', () => {
  test('starts with the newest jobs in Sweden', async ({ page, jobSearch }) => {
    await open(page, '/');
    expect(jobSearch.last).toEqual({ limit: '100', offset: '0', sort: 'pubdate-desc' });
    await expect(summary(page)).toHaveText('10 jobs');
  });

  test('sends the job title and shows the answer', async ({ page, jobSearch }) => {
    await open(page, '/');
    await page.getByLabel('Job title').fill('  test engineer ');
    await page.getByRole('button', { name: 'Find jobs' }).click();
    await expect(summary(page)).toHaveText('10 jobs for “test engineer”');
    expect(jobSearch.last).toEqual({ limit: '100', offset: '0', q: 'test engineer' });
    await expect(page).toHaveURL('/?q=test+engineer');
  });

  test('works with the Enter key', async ({ page, jobSearch }) => {
    await open(page, '/');
    await page.getByLabel('Job title').fill('qa');
    await page.getByLabel('Job title').press('Enter');
    await expect(summary(page)).toHaveText('10 jobs for “qa”');
    expect(jobSearch.last.q).toBe('qa');
  });

  test('shows only the last search when an earlier one answers late', async ({ page, jobSearch }) => {
    await open(page, '/');
    let release = () => {};
    jobSearch.wait = new Promise<void>((resolve) => { release = resolve; });
    jobSearch.ads = [ad({ id: '1', title: 'Slow and old', text: '' })];
    await page.getByLabel('Job title').fill('old');
    await page.getByRole('button', { name: 'Find jobs' }).click();
    await expect(summary(page)).toHaveText('Looking for jobs…');
    jobSearch.wait = undefined;
    jobSearch.ads = [ad({ id: '2', title: 'Quick and new', text: '' })];
    await page.getByLabel('Job title').fill('new');
    await page.getByRole('button', { name: 'Find jobs' }).click();
    await expect(jobs(page)).toContainText('Quick and new');
    release();
    await expect(summary(page)).toHaveText('1 job for “new”');
    await expect(jobs(page)).toHaveCount(1);
  });

  test('opens a saved search from its address', async ({ page, jobSearch }) => {
    await open(page, '/?q=qa&city=Solna');
    await expect(page.getByLabel('Job title')).toHaveValue('qa');
    await expect(page.getByLabel('County')).toHaveValue('Stockholm');
    await expect(page.getByLabel('City')).toHaveValue('Solna');
    expect(jobSearch.last.municipality).toBe('zHxw_uJZ_NJ8');
  });

  test('shows ad text as text, never as code', async ({ page, jobSearch }) => {
    const nasty = '<img src=x onerror=alert(1)><b>Tester</b>';
    jobSearch.ads = [ad({ id: '1', title: nasty, company: nasty, text: `Fluent Swedish is required ${nasty}` })];
    await open(page, `/?q=${encodeURIComponent(nasty)}`);
    await expect(jobs(page).getByRole('heading')).toContainText(nasty);
    await expect(page.locator('#results img, #results b, #summary img')).toHaveCount(0);
  });
});

test.describe('county and city', () => {
  test('a county searches at once and limits the cities', async ({ page, jobSearch }) => {
    await open(page);
    await page.getByLabel('County').selectOption('Skåne');
    await expect(summary(page)).toHaveText('10 jobs for “developer” in Skåne county');
    expect(jobSearch.last).toMatchObject({ q: 'developer', region: 'CaRE_1nn_cSU' });
    await expect(page.getByLabel('City').locator('option')).toHaveCount(34); // 33 and "All cities"
  });

  test('a city fills in its county, and is sent alone', async ({ page, jobSearch }) => {
    await open(page);
    await expect(page.getByLabel('City').locator('option')).toHaveCount(291);
    await page.getByLabel('City').selectOption('Göteborg');
    await expect(summary(page)).toHaveText('10 jobs for “developer” in Göteborg');
    await expect(page.getByLabel('County')).toHaveValue('Västra Götaland');
    expect(jobSearch.last.municipality).toBe('PVZL_BQT_XtL');
    expect(jobSearch.last).not.toHaveProperty('region');
  });

  test('an ad for several cities leads with the one searched for', async ({ page, jobSearch }) => {
    jobSearch.ads = [ad({ id: '1', title: 'Tester', company: 'Bryggan', city: 'Stockholm', alsoIn: ['Malmö', 'Solna'], text: '' })];
    const line = jobs(page).locator('.about p');
    await open(page);
    await expect(line).toHaveText('Bryggan, Stockholm and 2 more cities. Apply by 31 January 2027.');
    await page.getByLabel('County').selectOption('Skåne');
    await expect(line).toContainText('Bryggan, Malmö and 2 more cities.');
    await page.getByLabel('City').selectOption('Lund');
    await page.getByLabel('County').selectOption('');
    await page.getByLabel('City').selectOption('Solna');
    await expect(line).toContainText('Bryggan, Solna and 2 more cities.');
  });

  test('another county clears the city', async ({ page, jobSearch }) => {
    await open(page, '/?q=developer&city=Malmö');
    await page.getByLabel('County').selectOption('Stockholm');
    await expect(page.getByLabel('City')).toHaveValue('');
    await expect(summary(page)).toContainText('in Stockholm county');
    expect(jobSearch.last).not.toHaveProperty('municipality');
  });
});

test.describe('the four categories', () => {
  const expected: [string, string[]][] = [
    ['No Swedish needed', ['Lead Developer', 'Test Engineer', 'Support Developer']],
    ['Swedish not mentioned', ['Systemutvecklare', 'Frontendutvecklare']],
    ['Swedish is a plus', ['Embedded Developer', 'Software Developer']],
    ['Swedish required', ['Logistics Developer', 'Utvecklare inom inbyggda system', 'Backend Developer']],
  ];
  for (const [name, titles] of expected) {
    test(`"${name}" has the right jobs and count`, async ({ page }) => {
      await open(page);
      const section = page.locator('section').filter({ has: page.getByRole('heading', { name, exact: true }) });
      await expect(section.getByRole('heading', { level: 3 })).toHaveText(titles.map((title) => new RegExp(`^${title} \\(opens`)));
      await expect(category(page, name).locator('.count')).toHaveText(String(titles.length));
      await category(page, name).click();
      await expect(category(page, name)).toHaveAttribute('aria-pressed', 'true');
      await expect(jobs(page)).toHaveCount(titles.length);
      await page.getByRole('button', { name: 'Show all categories' }).click();
      await expect(jobs(page)).toHaveCount(ADS.length);
    });
  }

  test('shows why: a quote from the ad, or a reason', async ({ page }) => {
    await open(page);
    await expect(jobs(page).filter({ hasText: 'Embedded Developer' }).locator('.why')).toHaveText('“Fluent in English (Swedish is a plus).”');
    await expect(jobs(page).filter({ hasText: 'Embedded Developer' }).locator('strong')).toHaveText('Swedish is a plus');
    await expect(jobs(page).filter({ hasText: 'Backend Developer' }).locator('.why')).toHaveText('The employer listed Swedish as a must-have.');
  });

  test('mentions other languages without turning the job red', async ({ page }) => {
    await open(page);
    await expect(jobs(page).filter({ hasText: 'Support Developer' }).locator('.about p')).toHaveText('Bryggan, Malmö. Apply by 31 January 2027. Also asks for German.');
  });

  test('the checkboxes start off, and hide what they say', async ({ page }) => {
    await open(page);
    const quiet = page.getByLabel('Hide ads that don’t mention Swedish');
    const must = page.getByLabel('Hide Swedish required');
    await expect(quiet).not.toBeChecked();
    await expect(must).not.toBeChecked();
    await quiet.check();
    await expect(summary(page)).toHaveText('8 jobs for “developer”');
    await must.check();
    await expect(summary(page)).toHaveText('5 jobs for “developer”');
    await expect(page.getByRole('heading', { name: 'Swedish required', exact: true })).toHaveCount(0);
  });
});

test.describe('when there is nothing to show', () => {
  test('says so and offers a clean start', async ({ page, jobSearch }) => {
    jobSearch.ads = [];
    await open(page, '/?q=zzz&city=Solna');
    await expect(page.getByRole('heading', { name: 'No jobs match that search' })).toBeVisible();
    jobSearch.ads = ADS;
    await page.getByRole('button', { name: 'Clear the search' }).click();
    await expect(jobs(page)).toHaveCount(10);
    await expect(page.getByLabel('Job title')).toHaveValue('');
    await expect(page).toHaveURL('/');
  });

  test('says when the checkboxes hide everything', async ({ page, jobSearch }) => {
    jobSearch.ads = ADS.filter(({ id }) => id.startsWith('4'));
    await open(page);
    await page.getByLabel('Hide Swedish required').check();
    await expect(page.getByRole('heading', { name: 'Nothing to show in this view' })).toBeVisible();
    await page.getByRole('button', { name: 'Show every job' }).click();
    await expect(jobs(page)).toHaveCount(3);
  });

  for (const [fails, title] of [[500, 'The job search isn’t answering'], [429, 'Too many searches right now'], ['offline', 'Can’t reach the job search']] as const) {
    test(`explains a failed search (${fails}) and tries again`, async ({ page, jobSearch }) => {
      jobSearch.fails = fails;
      await open(page);
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      await expect(jobs(page)).toHaveCount(0);
      jobSearch.fails = undefined;
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(jobs(page)).toHaveCount(10);
    });
  }
});

test.describe('more than 100 jobs', () => {
  const many = Array.from({ length: 150 }, (_, n) => ad({ id: String(9000 + n), title: `Job ${n}`, text: '' }));

  test('loads the rest on request', async ({ page, jobSearch }) => {
    jobSearch.ads = many;
    await open(page);
    await expect(summary(page)).toHaveText('First 100 of 150 jobs for “developer”');
    await page.getByRole('button', { name: 'Load more jobs' }).click();
    await expect(summary(page)).toHaveText('150 jobs for “developer”');
    await expect(jobs(page)).toHaveCount(150);
    expect(jobSearch.last.offset).toBe('100');
    await expect(page.getByRole('button', { name: 'Load more jobs' })).toBeHidden();
  });

  test('shows no job twice when new ads push the list along', async ({ page, jobSearch }) => {
    jobSearch.ads = many;
    await open(page);
    jobSearch.ads = [ad({ id: '1', title: 'Just published', text: '' }), ...many];
    await page.getByRole('button', { name: 'Load more jobs' }).click();
    await expect(page.getByRole('button', { name: 'Load more jobs' })).toBeHidden();
    const links = await jobs(page).getByRole('link').evaluateAll((all) => all.map((link) => (link as HTMLAnchorElement).href));
    expect(new Set(links).size).toBe(links.length);
  });

  test('keeps the jobs on the page when loading more fails', async ({ page, jobSearch }) => {
    jobSearch.ads = many;
    await open(page);
    jobSearch.fails = 500;
    await page.getByRole('button', { name: 'Load more jobs' }).click();
    await expect(page.getByRole('heading', { name: 'The job search isn’t answering' })).toBeVisible();
    await expect(jobs(page)).toHaveCount(100);
    jobSearch.fails = undefined;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(jobs(page)).toHaveCount(150);
  });
});
