# ── Terraform Variables ──────────────────────────────────────────────────────

variable "aws_region" {
  description = "AWS region to deploy into"
  type        = string
  default     = "ap-south-1" # Mumbai
}

variable "project_name" {
  description = "Project name used for resource naming"
  type        = string
  default     = "devops-platform"
}

variable "instance_type" {
  description = "EC2 instance type for K3s server"
  type        = string
  default     = "t3.medium" # 2 vCPU, 4GB RAM — good for K3s
}

variable "key_pair_name" {
  description = "Name of the AWS key pair for SSH access"
  type        = string
  default     = "devops-platform-key"
}

variable "spot_max_price" {
  description = "Maximum spot price per hour (USD)"
  type        = string
  default     = "0.02" # ~₹1.7/hr — well above spot market price
}

variable "k3s_version" {
  description = "K3s version to install"
  type        = string
  default     = "v1.29.4+k3s1"
}
