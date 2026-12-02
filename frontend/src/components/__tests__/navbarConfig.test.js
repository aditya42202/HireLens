const { getNavItems } = require('../navbarConfig');

describe('getNavItems', () => {
  it('keeps interviewer dashboard and candidates routes separate', () => {
    const user = { role: 'interviewer', firstName: 'Alice', lastName: 'Smith' };

    const navItems = getNavItems(user);

    expect(navItems.find((item) => item.label === 'Dashboard')?.to).toBe('/dashboard/interviewer');
    expect(navItems.find((item) => item.label === 'Candidates')?.to).toBe('/candidate-reports');
    expect(navItems.find((item) => item.label === 'Interviews')?.to).toBe('/create-interview');
    expect(navItems.find((item) => item.label === 'Profile')?.to).toBe('/profile');
    expect(navItems.find((item) => item.label === 'Quiz Management')?.to).toBe('/quiz-management');
    expect(navItems.filter((item) => item.label === 'Candidates')).toHaveLength(1);
  });
});
