import { Workspace, type LayoutProps } from '../../tv1/Workspace';
export function ManagementLayout(props: LayoutProps) {
  return <Workspace {...props} manager={true} />;
}
