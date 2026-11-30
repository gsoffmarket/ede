import { describe, expect, it } from 'vitest';
import { identifyRules, type Lexicons } from '../src/langid/langid.ts';
import lexicons from '../src/langid/lexicons.v1.json';

const lex = lexicons as Lexicons;

describe('identifyRules', () => {
  it.each([
    ['en', 'I think this is the best thing that happened to me this year'],
    ['fr', 'Je ne sais pas pourquoi il est encore en retard pour la réunion'],
    ['de', 'Ich habe das nicht verstanden und es ist mir zu spät'],
    ['es', '¿Por qué el servicio es tan malo? Pero muy barato'],
    ['pt', 'Não gostei do atendimento, muito lento para uma loja assim'],
    ['hi', 'यह फिल्म बहुत अच्छी थी, मुझे बहुत पसंद आई'],
    ['pcm', 'Abeg wetin dey happen for this una office, wahala no dey finish'],
    ['yo', 'Ẹ ṣé gan-an fún iṣẹ́ rere tí ẹ ṣe fún wa'],
    ['ha', 'Wannan gwamnati ba ta da amfani ko kaɗan, kuma ƙasar tana cikin wahala'],
    ['ig', 'Chukwu gozie gi nwanne m, ihe ọma ka ị mere anyị'],
  ])('identifies %s', (want, text) => {
    const got = identifyRules(text, lex);
    expect(got.code, `identifyRules(${JSON.stringify(text)}) = ${JSON.stringify(got)}`).toBe(want);
  });

  it.each(['', '   ', '@user https://t.co/x 😂😂 123', 'ok'])('returns und for %j', (text) => {
    expect(identifyRules(text, lex).code).toBe('und');
  });

  it('returns und for a script none of the ten languages use', () => {
    expect(identifyRules('これは日本語の文章です', lex).code).toBe('und');
  });

  it('keeps English when Pidgin words are only shared with English', () => {
    expect(identifyRules('We no be the ones that make this happen', lex).code).toBe('en');
  });

  it('is deterministic', () => {
    const text = 'Abeg make una sabi say we dey here';
    expect(identifyRules(text, lex)).toEqual(identifyRules(text, lex));
  });
});
