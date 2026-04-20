# ── Terraform Outputs ────────────────────────────────────────────────────────

output "instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.k3s_server.id
}

output "public_ip" {
  description = "Elastic IP address (use for DuckDNS domain)"
  value       = aws_eip.k3s.public_ip
}

output "ssh_command" {
  description = "SSH command to connect to the K3s server"
  value       = "ssh -i ${var.key_pair_name}.pem ubuntu@${aws_eip.k3s.public_ip}"
}

output "kubeconfig_command" {
  description = "Command to get kubeconfig from K3s server"
  value       = "ssh -i ${var.key_pair_name}.pem ubuntu@${aws_eip.k3s.public_ip} 'sudo cat /etc/rancher/k3s/k3s.yaml' | sed 's/127.0.0.1/${aws_eip.k3s.public_ip}/g' > kubeconfig.yaml"
}

output "duckdns_setup" {
  description = "DuckDNS setup instructions"
  value       = "Point your DuckDNS subdomain to: ${aws_eip.k3s.public_ip}"
}
