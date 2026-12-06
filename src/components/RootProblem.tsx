import Alert from '@mui/material/Alert';
import Container from '@mui/material/Container';

export function RootProblem({ message }: { message: string }) {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Alert severity="warning">{message}</Alert>
    </Container>
  );
}
