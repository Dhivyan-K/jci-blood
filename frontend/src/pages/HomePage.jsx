import { motion } from 'framer-motion';
import { Droplet, HeartPulse } from 'lucide-react';
import ActionPanel from '../components/ActionPanel.jsx';
import DropHero from '../components/DropHero.jsx';
import useAuth from '../hooks/useAuth.js';
import useGreeting from '../hooks/useGreeting.js';
import { riseIn, stagger } from '../lib/motion.js';

export default function HomePage() {
  const { user } = useAuth();
  const greeting = useGreeting();
  const firstName = (user?.fullName || user?.username || '').trim().split(/\s+/)[0] || 'friend';

  return (
    <>
      <section
        aria-labelledby="welcome-title"
        className="grid items-center gap-6 md:grid-cols-[1.25fr_0.75fr]"
      >
        <motion.div variants={stagger(0.05, 0.09)} initial="hidden" animate="show">
          <motion.p
            variants={riseIn}
            className="inline-flex items-center gap-2 rounded-full bg-jci-soft px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-jci-deep"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-jci" aria-hidden="true" />
            {greeting}
          </motion.p>
          <motion.h1
            id="welcome-title"
            variants={riseIn}
            className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-tight text-blood-900 sm:text-6xl"
          >
            Hello, <span className="text-blood-600">{firstName}</span>
          </motion.h1>
          <motion.p
            variants={riseIn}
            className="mt-5 max-w-md text-lg leading-relaxed text-warm-600"
          >
            One donation can help save up to three lives. Today you can give, or ask for help,
            and a community will answer.
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="hidden justify-self-center md:block"
        >
          <DropHero className="w-52 lg:w-60" />
        </motion.div>
      </section>

      <section aria-label="Choose what you need" className="mt-12 flex flex-col gap-5 lg:flex-row">
        <ActionPanel
          index={0}
          tone="donate"
          to="/donate"
          icon={Droplet}
          title="Donate Blood"
          description="Offer to give and let people nearby know you’re ready when blood is needed."
          cta="Donate Blood"
        />
        <ActionPanel
          index={1}
          tone="request"
          to="/request"
          icon={HeartPulse}
          title="Request Blood"
          description="Need blood for yourself or someone you love? Reach willing donors in your community."
          cta="Request Blood"
        />
      </section>
    </>
  );
}
