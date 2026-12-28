import { describe } from 'vitest';
import { obstacleRounds } from '../support/obstacle-rounds';

describe('obstacles over many visits', () => obstacleRounds(0, 15));
