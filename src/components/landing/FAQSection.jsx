import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, HelpCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui'

const FAQS = [
  {
    question: 'What is CollabSpace?',
    answer:
      'CollabSpace is an all-in-one team workspace that brings together Kanban sprint boards, real-time team chat, live collaborative documents, whiteboards, and role-based permissions in one place.',
  },
  {
    question: 'How does real-time collaboration work?',
    answer:
      'Every update—moving a task card, sending a message, or editing a document—syncs across your team’s screens in real time so everyone stays aligned without refreshing.',
  },
  {
    question: 'How is data isolated between different workspaces?',
    answer:
      'Each workspace is strictly isolated at the database and storage level. Only authorized members of your workspace can view or edit your projects, discussions, and files.',
  },
  {
    question: 'Can I invite external guests or contractors?',
    answer:
      'Yes. Workspace administrators can assign the "Viewer" or "Guest" role to collaborators, giving them access strictly to assigned channels and project boards without granting administrative rights.',
  },
  {
    question: 'Can I export our team’s project data?',
    answer:
      'Absolutely. CollabSpace supports full data ownership. You can export issues, boards, channel archives, and documentation in standard JSON and Markdown formats at any time.',
  },
  {
    question: 'Is there a free tier for developers and small teams?',
    answer:
      'Yes! The Starter Plan is free forever for teams up to 5 members, including unlimited public channels, 3 active sprint boards, and full real-time WebSocket sync capabilities.',
  },
]

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <section id="faq" className="py-20 md:py-28 border-t border-[#D8D4C5] bg-[#EFECE0]/55 scroll-mt-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-12">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D4C5] bg-[#FAF9EE] px-3 py-1 text-xs font-semibold text-[#18181B]">
            <HelpCircle className="h-3.5 w-3.5 text-[#18181B]" />
            Frequently Asked Questions
          </div>

          <h2 className="font-editorial text-3xl sm:text-4xl tracking-tight text-[#18181B]">
            Got Questions? We Have Answers.
          </h2>

          <p className="text-sm text-[#585855] max-w-xl mx-auto">
            Everything you need to know about getting started, security, and team permissions.
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <Card
                key={faq.question}
                className={`rounded-2xl border transition-colors ${
                  isOpen ? 'border-[#18181B] bg-[#FAF9EE]' : 'border-[#D8D4C5] bg-[#FAF9EE]/80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between p-5 text-left text-sm sm:text-base font-semibold text-foreground focus:outline-none cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-brand' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 pt-0 text-xs sm:text-sm text-muted-foreground leading-relaxed border-t border-border/40 mt-1 pt-3">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}

