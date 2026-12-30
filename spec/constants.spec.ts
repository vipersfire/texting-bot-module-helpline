import { expect } from 'chai';
import { describe, it } from 'mocha';

import { ConfigConstants } from '../src/constants';
import { TEXT_COMMAND_PREFIX } from '../src/constants/constants.configurations';

describe('constants domain', () => {
  describe('TEXT_COMMAND_PREFIX', () => {
    it('defines the txt command prefix', () => {
      expect(TEXT_COMMAND_PREFIX, 'command prefix must stay in sync with the parser contract').to.equal('txt');
    });

    it('is a lowercase alphabetic token safe to embed in a regular expression', () => {
      expect(typeof TEXT_COMMAND_PREFIX, 'prefix must be a string').to.equal('string');
      expect(TEXT_COMMAND_PREFIX, 'prefix must be lowercase for case-insensitive matching').to.equal(
        TEXT_COMMAND_PREFIX.toLowerCase(),
      );
      expect(TEXT_COMMAND_PREFIX, 'prefix must not contain regex metacharacters').to.match(/^[a-z]+$/);
    });

    it('is re-exported unchanged by the constants barrel', () => {
      expect(ConfigConstants.TEXT_COMMAND_PREFIX, 'barrel export must match the direct export').to.equal(
        TEXT_COMMAND_PREFIX,
      );
    });
  });
});
