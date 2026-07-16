import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native-paper';
import AnimatedListItem from '../src/components/common/AnimatedListItem';

jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  RN.Animated.timing = () => ({ start: jest.fn() });
  RN.Animated.parallel = () => ({ start: jest.fn() });
  return RN;
});

describe('AnimatedListItem', () => {
  it('renders children correctly', () => {
    let tree: any;
    act(() => {
      tree = renderer.create(
        <AnimatedListItem index={0}>
          <Text>Test Child</Text>
        </AnimatedListItem>
      );
    });

    expect(tree.toJSON()).toBeTruthy();
  });
});
