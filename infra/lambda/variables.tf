variable "aws_region" {
  description = "Región de AWS de la Lambda (debe coincidir con la del backend)."
  type        = string
  default     = "us-east-2"
}

variable "function_name" {
  description = "Nombre de la función. Debe empezar con notifications- (permisos del rol del pipeline)."
  type        = string
  default     = "notifications-lambda"
}

variable "memory_size" {
  description = "Memoria en MB. Java necesita al menos 512 para cold starts razonables."
  type        = number
  default     = 512
}

variable "timeout" {
  description = "Tiempo máximo de ejecución en segundos."
  type        = number
  default     = 15
}

variable "log_retention_days" {
  description = "Días que se conservan los logs en CloudWatch."
  type        = number
  default     = 14
}

variable "alarm_email" {
  description = "Correo que recibe la alarma de errores. Vacío = sin suscripción."
  type        = string
  default     = ""

  validation {
    condition     = trimspace(var.alarm_email) == "" || can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", trimspace(var.alarm_email)))
    error_message = "alarm_email debe ser un correo válido (ej. nombre@dominio.com) o vacío."
  }
}
