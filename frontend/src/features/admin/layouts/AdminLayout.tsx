import { Workspace, type LayoutProps } from '../../tv1/Workspace';
export function AdminLayout(props: LayoutProps) {
  return <Workspace {...props} manager={false} />;
}
