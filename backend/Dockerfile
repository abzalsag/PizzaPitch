FROM golang:1.26-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -o /api ./cmd/api
FROM alpine:3.23
COPY --from=build /api /api
USER 65532
EXPOSE 8080
ENTRYPOINT ["/api"]
