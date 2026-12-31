import { Icon } from '../components/Icon';
import { Markdown } from '../components/Markdown';
import { Tags } from '../components/Tags';
import { contact, services } from '../data';
import { Empty, type SectionProps } from './shared';

export function Services({ head, onOpen }: SectionProps) {
  if (!services.length) {
    return (
      <Empty head={head} onOpen={onOpen}>
        No services listed yet.
      </Empty>
    );
  }
  return (
    <section className="pane">
      {head}
      <ul className="cards offers">
        {services.map((service) => (
          <li className="card" key={service.id}>
            <Icon name={service.icon} title={service.title} />
            <h3>{service.title}</h3>
            {service.description && <Markdown text={service.description} />}
            {service.includes.length > 0 && <Tags of={service.includes} />}
            {contact.email && (
              <p className="links">
                <a
                  className="link"
                  href={`mailto:${contact.email}?subject=${encodeURIComponent(service.title)}`}
                >
                  Ask about this<span className="sr">: {service.title}</span>
                </a>
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
