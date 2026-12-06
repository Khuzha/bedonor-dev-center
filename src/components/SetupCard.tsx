import Alert from '@mui/material/Alert';

export function SetupCard() {
  return (
    <Alert severity="info" sx={{ my: 2 }}>
      Jira is not connected, so every task shows as To Do. Create an Atlassian API token and put <code>JIRA_EMAIL</code> and{' '}
      <code>JIRA_API_TOKEN</code> (optionally <code>JIRA_BASE_URL</code>) in <code>dev-center/.env</code>, restart, then press Sync Jira.
    </Alert>
  );
}
