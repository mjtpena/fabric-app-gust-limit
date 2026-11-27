import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Gust Limit — Market Wind Calls',
  scenes: [
    {
      name: 'Windsock row',
      say: 'At first light across the winter market, eighteen calibrated windsocks show each structure against its own gust limit.',
      act: async (page) => {
        await page.goto('/');
        await page.getByTestId('windsock-row-stage').waitFor();
      },
    },
    {
      name: 'Lens switch',
      say: 'Switch to Overturning FS to spot stalls whose open face into the wind drops their ballast safety factor below 1.5.',
      act: async (page) => {
        await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Overturning/ }).click();
      },
    },
    {
      name: 'Today focus',
      say: 'The Today panel ranks structures hitting their limit, highlighting the inflatable and wheel closed on mean wind.',
      act: async (page) => {
        await page.getByRole('button', { name: /Snow Globe Bounce|Harbour Wheel/ }).first().click();
      },
    },
    {
      name: 'View-as switch',
      say: 'Toggle between Event director and Site manager to separate rigging checks from override approvals.',
      act: async (page) => {
        await page.getByRole('radio', { name: 'Site mgr' }).click();
        await page.getByRole('radio', { name: 'Director' }).click();
      },
    },
    {
      name: 'Strike call governance',
      say: 'In Strike call, attempting to override an inflatable close limit is refused outright by the domain rule.',
      act: async (page) => {
        await page.goto('/#/strike');
        await page.getByRole('heading', { name: 'Strike call' }).waitFor();
      },
    },
  ],
};
