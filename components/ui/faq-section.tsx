
'use client';
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface FaqProItem {
  id: string;
  question: string;
  answer: string;
}

const items: FaqProItem[] = [
  { id: '1', question: 'What is Lasgidi Tings Kitchen?', answer: 'Lasgidi Tings Kitchen is a Hamilton-based food brand dedicated to bringing authentic Lagos flavors to Canada.' },
  { id: '2', question: 'What type of meals do you specialize in?', answer: 'We specialize in Nigerian cuisine, including Lagos street food favorites and premium traditional dishes.' },
  { id: '3', question: 'Are your meals authentic Nigerian recipes?', answer: 'Yes. Our meals are inspired by authentic Nigerian recipes and prepared with passion.' },
  { id: '4', question: 'Where do you deliver?', answer: 'We deliver throughout Hamilton and selected surrounding areas.' },
  { id: '5', question: 'Are your meals cooked fresh?', answer: 'Yes. Every order is prepared with freshness and quality in mind.' },
  { id: '6', question: 'Can I order for a special occasion?', answer: 'Absolutely. We cater for birthdays, celebrations, corporate events, and private gatherings.' },
  { id: '7', question: 'Do you offer catering services?', answer: 'Yes. Our catering services are available for events of various sizes.' },
  { id: '8', question: 'What foods are available?', answer: 'Our menu features a variety of Lagos-inspired street food and premium Nigerian dishes.' },
  { id: '9', question: 'Are your portions generous?', answer: 'Yes. We take pride in offering satisfying portions and excellent value.' },
  { id: '10', question: 'How can I place an order?', answer: 'Orders can be placed directly through our available ordering channels.' },
  { id: '11', question: 'How far in advance should I order?', answer: 'For regular meals, short notice may be sufficient. For catering, advance notice is recommended.' },
  { id: '12', question: 'Why should I choose Lasgidi Tings Kitchen?', answer: 'Because we combine authentic taste, fresh ingredients, quality service, and a genuine passion for Nigerian cuisine.' },
  { id: '13', question: 'What is your mission?', answer: 'To bring the authentic taste of Lagos to Canada while delivering memorable food experiences.' },
  { id: '14', question: 'How can I stay connected?', answer: 'Follow us on social media and visit our website for updates, offers, and new menu additions.' }
];

export function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenId(openId === id ? null : id);
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div 
            key={item.id} 
            className={"border-b border-[var(--bdr)] pb-4 transition-all"}
          >
            <div className="flex justify-between items-start text-[0.95rem] font-bold text-[var(--txt)]">
              <span className="mt-1 pr-6 leading-relaxed">{item.question}</span>
              <button 
                onClick={(e) => toggle(item.id, e)}
                className="p-2 -mr-2 cursor-pointer rounded-full hover:bg-[var(--glass)] transition-colors flex-shrink-0"
                aria-label="Toggle answer"
              >
                <ChevronDown 
                  className={"w-5 h-5 text-white transition-transform duration-400 ease-[cubic-bezier(0.34,1.56,0.64,1)] " + (isOpen ? "rotate-180" : "")} 
                />
              </button>
            </div>
            <div 
              className={"overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"}
              style={{ maxHeight: isOpen ? '200px' : '0', marginTop: isOpen ? '12px' : '0', opacity: isOpen ? 1 : 0 }}
            >
              <p className="text-[0.85rem] text-[var(--txt-m)] leading-[1.6]">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

