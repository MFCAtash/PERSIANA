import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SearchDialog } from '../src';

afterEach(cleanup);

describe('SearchDialog grouped command palette', () => {
  it('prints one header per group and keeps unsafe links neutralised', () => {
    render(
      <SearchDialog
        open
        onClose={() => {}}
        title="Search"
        closeLabel="Close"
        searchLabel="Term"
        query="x"
        onQueryChange={() => {}}
        results={[
          { id: '1', title: 'A', href: '/works/a', group: 'Works' },
          { id: '2', title: 'B', href: '/works/b', group: 'Works' },
          { id: '3', title: 'C', href: '/kings/c', group: 'Kings' },
          { id: '4', title: 'D', href: 'javascript:alert(1)', group: 'Kings' },
        ]}
      />,
    );

    const groups = [...document.querySelectorAll('.ui-sr-group')].map((el) => el.textContent);
    expect(groups).toEqual(['Works', 'Kings']);

    const unsafe = screen.getByText('D').closest('a') as HTMLAnchorElement;
    expect(unsafe.getAttribute('href')).toBe('#');
  });

  it('renders no group header when results are ungrouped', () => {
    render(
      <SearchDialog
        open
        onClose={() => {}}
        title="Search"
        closeLabel="Close"
        searchLabel="Term"
        query="x"
        onQueryChange={() => {}}
        results={[{ id: '1', title: 'A', href: '/works/a' }]}
      />,
    );
    expect(screen.getByText('A')).toBeTruthy();
    expect(document.querySelectorAll('.ui-sr-group')).toHaveLength(0);
  });
});