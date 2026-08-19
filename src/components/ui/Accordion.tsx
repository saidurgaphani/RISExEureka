import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import './Accordion.css';

interface AccordionItem {
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItem[];
  className?: string;
}

export const Accordion: React.FC<AccordionProps> = ({ items, className = '' }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className={`accordion ${className}`}>
      {items.map((item, index) => (
        <div key={index} className={`accordion__item ${openIndex === index ? 'accordion__item--open' : ''}`}>
          <button
            className="accordion__trigger"
            onClick={() => toggle(index)}
            aria-expanded={openIndex === index}
          >
            <span className="accordion__question">{item.question}</span>
            <ChevronDown className="accordion__chevron" size={20} />
          </button>
          <div className="accordion__content">
            <div className="accordion__answer">
              <p>{item.answer}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
