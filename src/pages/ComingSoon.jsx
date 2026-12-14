import { EmptyState, PageHeader } from '../components/ui';
export default function ComingSoon({ title }) {
  return (<><PageHeader title={title} /><EmptyState title="Em construção" text="Esta área chega nas próximas etapas." /></>);
}
