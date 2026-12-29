import { describe, expect, it } from 'vitest';
import { getWeeklyGoalMessage, getWeekSoFarMessage, workoutsThisWeek } from './weeklyGoal';

describe('getWeeklyGoalMessage', () => {
  it('says nothing without a goal', () => {
    expect(getWeeklyGoalMessage(2, null)).toBeNull();
    expect(getWeeklyGoalMessage(2, 0)).toBeNull();
  });
  it('distinguishes exceeded, met and in progress', () => {
    expect(getWeeklyGoalMessage(4, 3)).toBe('You exceeded your 3-day goal — great week!');
    expect(getWeeklyGoalMessage(3, 3)).toBe('You hit your 3-day goal this week');
    expect(getWeeklyGoalMessage(1, 3)).toBe('1 of 3 days done — finish strong!');
    expect(getWeeklyGoalMessage(0, 1)).toBe('0 of 1 day done — finish strong!');
  });
});

describe('getWeekSoFarMessage', () => {
  it('says nothing without a goal', () => {
    expect(getWeekSoFarMessage(1, null)).toBeNull();
    expect(getWeekSoFarMessage(1, undefined)).toBeNull();
    expect(getWeekSoFarMessage(1, 0)).toBeNull();
  });
  it('says what is done and what is left', () => {
    expect(getWeekSoFarMessage(1, 4)).toBe('1 of 4 this week, 3 to go');
    expect(getWeekSoFarMessage(3, 4)).toBe('3 of 4 this week, 1 to go');
  });
  it('has nothing left to go at the goal and past it', () => {
    expect(getWeekSoFarMessage(4, 4)).toBe('4 of 4 this week, goal reached');
    expect(getWeekSoFarMessage(5, 4)).toBe('5 workouts this week, your goal was 4');
  });
});

describe('workoutsThisWeek', () => {
  const session = (id: number, completed = true) => ({ id, completed });
  it('counts the workout just finished once, whether or not the calendar has it', () => {
    expect(workoutsThisWeek([], 7)).toBe(1);
    expect(workoutsThisWeek([session(5)], 7)).toBe(2);
    expect(workoutsThisWeek([session(5), session(7)], 7)).toBe(2);
    expect(workoutsThisWeek([session(5), session(7, false)], 7)).toBe(2);
  });
  it('leaves out one that is not finished', () => {
    expect(workoutsThisWeek([session(5, false)], 7)).toBe(1);
  });
});
