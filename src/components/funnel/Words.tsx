import { Fragment } from 'react';
import { vars } from './ui';

/* Naslov razložen na reči: svaka izranja iz sopstvene maske. */
export function Words({ text }: { text: string }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="fx-word">
            <span style={vars({ '--w': i })}>{word}</span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </>
  );
}
